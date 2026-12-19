/**
 * Subject cutout for the Remove background toggle.
 *
 * Classical computer vision, no model weights and no uploads:
 *
 *   1. Colour models — a diagonal Gaussian mixture describes the frame
 *      border (background); a second mixture describes the interior
 *      colours that sit far from it (candidate subject).
 *   2. Energy cut — a grid-graph min-cut splits subject from background,
 *      balancing per-pixel colour likelihood against neighbour agreement,
 *      so regions stay coherent instead of flipping on noise.
 *   3. Shape and edge — islands without subject evidence are dropped,
 *      holes are filled, and the boundary is feathered so the cutout
 *      reads as a real matte.
 *
 * The analysis runs at reduced resolution on typed arrays; the matte is
 * composited at full size in one blend.
 */

const WORK_MAX = 288;
const MIXTURE = 4;
const CUT_ROUNDS = 2;
const GAMMA = 22;
const INF_CAP = 1e9;

type Mixture = {
  pi: Float64Array;
  mean: Float64Array;
  variance: Float64Array;
};

/** sRGB → CIE Lab (D65). Write into out at outOffset. */
function toLab(data: Uint8ClampedArray, offset: number, out: Float32Array, outOffset: number): void {
  let r = data[offset] / 255;
  let g = data[offset + 1] / 255;
  let b = data[offset + 2] / 255;
  r = r <= 0.04045 ? r / 12.92 : ((r + 0.055) / 1.055) ** 2.4;
  g = g <= 0.04045 ? g / 12.92 : ((g + 0.055) / 1.055) ** 2.4;
  b = b <= 0.04045 ? b / 12.92 : ((b + 0.055) / 1.055) ** 2.4;
  const x = (r * 0.4124 + g * 0.3576 + b * 0.1805) / 0.9505;
  const y = r * 0.2126 + g * 0.7152 + b * 0.0722;
  const z = (r * 0.0193 + g * 0.1192 + b * 0.9505) / 1.089;
  const fx = x > 0.008856 ? Math.cbrt(x) : 7.787 * x + 16 / 116;
  const fy = y > 0.008856 ? Math.cbrt(y) : 7.787 * y + 16 / 116;
  const fz = z > 0.008856 ? Math.cbrt(z) : 7.787 * z + 16 / 116;
  out[outOffset] = 116 * fy - 16;
  out[outOffset + 1] = 500 * (fx - fy);
  out[outOffset + 2] = 200 * (fy - fz);
}

function labSq(a: Float32Array | Float64Array, ai: number, b: Float32Array | Float64Array, bi: number): number {
  const dl = a[ai] - b[bi];
  const da = a[ai + 1] - b[bi + 1];
  const db = a[ai + 2] - b[bi + 2];
  return dl * dl + da * da + db * db;
}

/** Fit a small diagonal mixture by seeded k-means on Lab samples. */
function fitMixture(samples: Float32Array, count: number): Mixture {
  const pi = new Float64Array(MIXTURE);
  const mean = new Float64Array(MIXTURE * 3);
  const variance = new Float64Array(MIXTURE * 3);
  variance.fill(16); // empty clusters must stay finite, or likelihoods turn to NaN
  const assignment = new Int32Array(count);
  if (count === 0) {
    variance.fill(16);
    return { pi, mean, variance };
  }

  // Farthest-point seeding keeps the initial centres spread out.
  const chosen: number[] = [0];
  for (let k = 1; k < MIXTURE; k += 1) {
    let far = 0;
    let farDist = -1;
    for (let i = 0; i < count; i += 1) {
      let nearest = Infinity;
      for (const c of chosen) {
        const d = labSq(samples, i * 3, samples, c * 3);
        if (d < nearest) nearest = d;
      }
      if (nearest > farDist) {
        farDist = nearest;
        far = i;
      }
    }
    chosen.push(far);
  }
  for (let k = 0; k < MIXTURE; k += 1) {
    const s = chosen[k] * 3;
    mean[k * 3] = samples[s];
    mean[k * 3 + 1] = samples[s + 1];
    mean[k * 3 + 2] = samples[s + 2];
  }

  for (let iter = 0; iter < 6; iter += 1) {
    for (let i = 0; i < count; i += 1) {
      let best = 0;
      let bestDist = Infinity;
      for (let k = 0; k < MIXTURE; k += 1) {
        const d = labSq(samples, i * 3, mean, k * 3);
        if (d < bestDist) {
          bestDist = d;
          best = k;
        }
      }
      assignment[i] = best;
    }
    const sums = new Float64Array(MIXTURE * 3);
    const counts = new Int32Array(MIXTURE);
    for (let i = 0; i < count; i += 1) {
      const k = assignment[i];
      counts[k] += 1;
      sums[k * 3] += samples[i * 3];
      sums[k * 3 + 1] += samples[i * 3 + 1];
      sums[k * 3 + 2] += samples[i * 3 + 2];
    }
    for (let k = 0; k < MIXTURE; k += 1) {
      if (counts[k] === 0) continue;
      mean[k * 3] = sums[k * 3] / counts[k];
      mean[k * 3 + 1] = sums[k * 3 + 1] / counts[k];
      mean[k * 3 + 2] = sums[k * 3 + 2] / counts[k];
    }
  }

  const counts = new Int32Array(MIXTURE);
  const sums = new Float64Array(MIXTURE * 3);
  const squares = new Float64Array(MIXTURE * 3);
  for (let i = 0; i < count; i += 1) {
    const k = assignment[i];
    counts[k] += 1;
    for (let c = 0; c < 3; c += 1) {
      const v = samples[i * 3 + c];
      sums[k * 3 + c] += v;
      squares[k * 3 + c] += v * v;
    }
  }
  for (let k = 0; k < MIXTURE; k += 1) {
    pi[k] = counts[k] / count;
    if (counts[k] > 0) {
      for (let c = 0; c < 3; c += 1) {
        mean[k * 3 + c] = sums[k * 3 + c] / counts[k];
        const spread = squares[k * 3 + c] / counts[k] - mean[k * 3 + c] ** 2;
        variance[k * 3 + c] = Math.max(spread, 4);
      }
    }
  }
  return { pi, mean, variance };
}

/** Chroma-only affinity: ignores lightness so shadows still read as their surface. */
function mixtureNLLAb(mix: Mixture, lab: Float32Array, index: number): number {
  let likelihood = 0;
  const a = lab[index + 1];
  const b = lab[index + 2];
  for (let k = 0; k < MIXTURE; k += 1) {
    if (mix.pi[k] <= 0) continue;
    const v1 = mix.variance[k * 3 + 1];
    const v2 = mix.variance[k * 3 + 2];
    const d1 = a - mix.mean[k * 3 + 1];
    const d2 = b - mix.mean[k * 3 + 2];
    const gaussian =
      Math.exp(-(d1 * d1) / (2 * v1) - (d2 * d2) / (2 * v2)) / (2.5066 * Math.sqrt(v1 * v2));
    likelihood += mix.pi[k] * gaussian;
  }
  return -Math.log(Math.max(likelihood, 1e-12));
}

function mixtureNLL(mix: Mixture, lab: Float32Array, index: number): number {
  let likelihood = 0;
  const l = lab[index];
  const a = lab[index + 1];
  const b = lab[index + 2];
  for (let k = 0; k < MIXTURE; k += 1) {
    if (mix.pi[k] <= 0) continue;
    const v0 = mix.variance[k * 3];
    const v1 = mix.variance[k * 3 + 1];
    const v2 = mix.variance[k * 3 + 2];
    const d0 = l - mix.mean[k * 3];
    const d1 = a - mix.mean[k * 3 + 1];
    const d2 = b - mix.mean[k * 3 + 2];
    const gaussian =
      Math.exp(-(d0 * d0) / (2 * v0) - (d1 * d1) / (2 * v1) - (d2 * d2) / (2 * v2)) /
      (2.5066 * Math.sqrt(v0 * v1 * v2));
    likelihood += mix.pi[k] * gaussian;
  }
  return Math.min(24, -Math.log(Math.max(likelihood, 1e-12)));
}

/** Dinic max-flow on typed arrays; edges come in residual pairs (index ^ 1). */
class MaxFlow {
  private head: Int32Array;
  private to: Int32Array;
  private next: Int32Array;
  private cap: Float64Array;
  private count = 0;
  private level: Int32Array;
  private cursor: Int32Array;
  private queue: Int32Array;

  constructor(nodeCount: number, edgeSlots: number) {
    this.head = new Int32Array(nodeCount).fill(-1);
    this.to = new Int32Array(edgeSlots);
    this.next = new Int32Array(edgeSlots);
    this.cap = new Float64Array(edgeSlots);
    this.level = new Int32Array(nodeCount);
    this.cursor = new Int32Array(nodeCount);
    this.queue = new Int32Array(nodeCount);
  }

  addEdge(u: number, v: number, capacity: number): void {
    this.to[this.count] = v;
    this.cap[this.count] = capacity;
    this.next[this.count] = this.head[u];
    this.head[u] = this.count;
    this.count += 1;
    this.to[this.count] = u;
    this.cap[this.count] = 0;
    this.next[this.count] = this.head[v];
    this.head[v] = this.count;
    this.count += 1;
  }

  private buildLevels(source: number, sink: number): boolean {
    this.level.fill(-1);
    this.level[source] = 0;
    let head = 0;
    let tail = 0;
    this.queue[tail++] = source;
    while (head < tail) {
      const u = this.queue[head++];
      for (let e = this.head[u]; e !== -1; e = this.next[e]) {
        const v = this.to[e];
        if (this.cap[e] > 1e-9 && this.level[v] === -1) {
          this.level[v] = this.level[u] + 1;
          this.queue[tail++] = v;
        }
      }
    }
    return this.level[sink] !== -1;
  }

  private augment(source: number, sink: number): number {
    const path: number[] = [];
    const nodes: number[] = [source];
    let u = source;
    for (;;) {
      if (u === sink) {
        let bottle = Infinity;
        for (const e of path) if (this.cap[e] < bottle) bottle = this.cap[e];
        for (const e of path) {
          this.cap[e] -= bottle;
          this.cap[e ^ 1] += bottle;
        }
        return bottle;
      }
      let advanced = false;
      for (let e = this.cursor[u]; e !== -1; e = this.next[e]) {
        const v = this.to[e];
        if (this.cap[e] > 1e-9 && this.level[v] === this.level[u] + 1) {
          this.cursor[u] = e;
          path.push(e);
          nodes.push(v);
          u = v;
          advanced = true;
          break;
        }
      }
      if (!advanced) {
        this.cursor[u] = -1;
        this.level[u] = -1;
        if (u === source) return 0;
        path.pop();
        nodes.pop();
        u = nodes[nodes.length - 1];
      }
    }
  }

  run(source: number, sink: number): void {
    while (this.buildLevels(source, sink)) {
      this.cursor.set(this.head);
      while (this.augment(source, sink) > 1e-9) {
        // keep pushing flow until this level graph blocks
      }
    }
  }

  sourceSide(source: number): Uint8Array {
    const seen = new Uint8Array(this.head.length);
    seen[source] = 1;
    let head = 0;
    let tail = 0;
    this.queue[tail++] = source;
    while (head < tail) {
      const u = this.queue[head++];
      for (let e = this.head[u]; e !== -1; e = this.next[e]) {
        const v = this.to[e];
        if (this.cap[e] > 1e-9 && !seen[v]) {
          seen[v] = 1;
          this.queue[tail++] = v;
        }
      }
    }
    return seen;
  }
}

function gatherSamples(
  lab: Float32Array,
  indices: Int32Array,
  stride: number,
): { samples: Float32Array; count: number } {
  const picked = Math.max(1, Math.ceil(indices.length / stride));
  const samples = new Float32Array(picked * 3);
  let count = 0;
  for (let i = 0; i < indices.length; i += stride) {
    const p = indices[i] * 3;
    samples[count * 3] = lab[p];
    samples[count * 3 + 1] = lab[p + 1];
    samples[count * 3 + 2] = lab[p + 2];
    count += 1;
  }
  return { samples, count };
}

export function keyOutBackground(
  image: HTMLImageElement | HTMLCanvasElement,
  options: { borderBandRatio?: number; subjectSeedRatio?: number } = {},
): HTMLCanvasElement {
  const sourceWidth = ("naturalWidth" in image && image.naturalWidth) || image.width;
  const sourceHeight = ("naturalHeight" in image && image.naturalHeight) || image.height;

  const canvas = document.createElement("canvas");
  canvas.width = sourceWidth;
  canvas.height = sourceHeight;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("Your browser could not create a canvas for this image.");
  context.drawImage(image, 0, 0, sourceWidth, sourceHeight);

  // Reduced-resolution analysis; the matte is upscaled at composite time.
  const scale = Math.min(1, WORK_MAX / Math.max(sourceWidth, sourceHeight));
  const workW = Math.max(2, Math.round(sourceWidth * scale));
  const workH = Math.max(2, Math.round(sourceHeight * scale));
  const work = document.createElement("canvas");
  work.width = workW;
  work.height = workH;
  const workCtx = work.getContext("2d", { willReadFrequently: true });
  if (!workCtx) throw new Error("Your browser could not create a canvas for this image.");
  workCtx.drawImage(image, 0, 0, workW, workH);
  const rgba = workCtx.getImageData(0, 0, workW, workH).data;
  const total = workW * workH;

  const lab = new Float32Array(total * 3);
  for (let i = 0; i < total; i += 1) toLab(rgba, i * 4, lab, i * 3);

  const borderBandRatio = Math.max(0.01, Math.min(0.15, options.borderBandRatio ?? 0.06));
  const band = Math.max(2, Math.round(Math.min(workW, workH) * borderBandRatio));
  const borderList: number[] = [];
  const interiorList: number[] = [];
  for (let y = 0; y < workH; y += 1) {
    for (let x = 0; x < workW; x += 1) {
      const i = y * workW + x;
      if (rgba[i * 4 + 3] < 8) continue; // pre-existing transparency stays empty
      const onFrame = x < band || y < band || x >= workW - band || y >= workH - band;
      (onFrame ? borderList : interiorList).push(i);
    }
  }

  const borderIdx = Int32Array.from(borderList);

  // Hard background: the frame band and pre-existing transparency.
  const hardBg = new Uint8Array(total);
  for (const i of borderIdx) hardBg[i] = 1;
  for (let i = 0; i < total; i += 1) if (rgba[i * 4 + 3] < 8) hardBg[i] = 1;

  const labels = new Uint8Array(total);
  const seedSet = new Set<number>();

  if (borderIdx.length >= 32) {
    const borderFit = gatherSamples(lab, borderIdx, 2);
    let bgMixture = fitMixture(borderFit.samples, borderFit.count);

    // Candidate subject: interior colours least like the frame. A pixel that
    // matches the frame's chroma but sits darker reads as a shadow of the
    // same surface, so it never seeds the subject.
    let bgLmin = Infinity;
    let bgLmax = -Infinity;
    for (const i of borderIdx) {
      const l = lab[i * 3];
      if (l < bgLmin) bgLmin = l;
      if (l > bgLmax) bgLmax = l;
    }
    const scored = interiorList.map((i) => {
      const shadowLike =
        mixtureNLLAb(bgMixture, lab, i * 3) < 9 &&
        lab[i * 3] >= bgLmin - 35 &&
        lab[i * 3] <= bgLmax + 35;
      return { i, nll: shadowLike ? -1 : mixtureNLL(bgMixture, lab, i * 3) };
    });
    scored.sort((a, b) => b.nll - a.nll);
    const candidates = scored.filter((s) => s.nll >= 0);
    // Keep the foreground model anchored to the strongest subject pixels.
    // A large fixed seed fraction contaminates the subject model with unrelated
    // background regions, especially in outdoor and room scenes.
    const subjectSeedRatio = Math.max(0.04, Math.min(0.3, options.subjectSeedRatio ?? 0.28));
    const seedCount = Math.min(
      candidates.length,
      Math.max(32, Math.floor(interiorList.length * subjectSeedRatio)),
    );
    for (let s = 0; s < seedCount; s += 1) seedSet.add(candidates[s].i);
    const fgSeedList = Int32Array.from(candidates.slice(0, seedCount).map((s) => s.i));
    const bgTrainList = Int32Array.from(
      interiorList.filter((i) => !seedSet.has(i)).concat(Array.from(borderIdx)),
    );
    const fgFit = gatherSamples(lab, fgSeedList, 1);
    let fgMixture = fitMixture(fgFit.samples, fgFit.count);
    const bgTrainFit = gatherSamples(lab, bgTrainList, 4);
    bgMixture = fitMixture(bgTrainFit.samples, bgTrainFit.count);
    for (const i of fgSeedList) labels[i] = 1;

      for (let round = 0; round < CUT_ROUNDS; round += 1) {
        const dataFg = new Float64Array(total);
        const dataBg = new Float64Array(total);
        for (let i = 0; i < total; i += 1) {
          if (hardBg[i]) {
            dataBg[i] = 0;
            dataFg[i] = INF_CAP;
            continue;
          }
          dataFg[i] = mixtureNLL(fgMixture, lab, i * 3);
          dataBg[i] = mixtureNLL(bgMixture, lab, i * 3);
        }

        // Smoothness: colour-similar neighbours are cheap to agree with.
        let meanSq = 0;
        let pairCount = 0;
        for (let y = 0; y < workH; y += 2) {
          for (let x = 0; x < workW - 1; x += 2) {
            const i = y * workW + x;
            meanSq += labSq(lab, i * 3, lab, (i + 1) * 3);
            pairCount += 1;
          }
        }
        const beta = 1 / Math.max(1e-6, 2 * (pairCount ? meanSq / pairCount : 1));

        const source = total;
        const sink = total + 1;
        const flow = new MaxFlow(total + 2, total * 12 + 8);
        for (let i = 0; i < total; i += 1) {
          flow.addEdge(source, i, dataBg[i]);
          flow.addEdge(i, sink, dataFg[i]);
          const x = i % workW;
          const y = (i / workW) | 0;
          if (x < workW - 1) {
            const w = GAMMA * Math.exp(-beta * labSq(lab, i * 3, lab, (i + 1) * 3));
            flow.addEdge(i, i + 1, w);
            flow.addEdge(i + 1, i, w);
          }
          if (y < workH - 1) {
            const w = GAMMA * Math.exp(-beta * labSq(lab, i * 3, lab, (i + workW) * 3));
            flow.addEdge(i, i + workW, w);
            flow.addEdge(i + workW, i, w);
          }
        }
        flow.run(source, sink);
        const cut = flow.sourceSide(source);
        for (let i = 0; i < total; i += 1) labels[i] = hardBg[i] ? 0 : cut[i];

        if (round + 1 < CUT_ROUNDS) {
          const fgList: number[] = [];
          const bgList: number[] = [];
          for (let i = 0; i < total; i += 1) {
            if (hardBg[i]) continue;
            (labels[i] ? fgList : bgList).push(i);
          }
          if (fgList.length > 8 && bgList.length > 8) {
            const fgRefit = gatherSamples(lab, Int32Array.from(fgList), Math.max(1, fgList.length >> 12) || 1);
            const bgRefit = gatherSamples(lab, Int32Array.from(bgList), Math.max(1, bgList.length >> 12) || 1);
            fgMixture = fitMixture(fgRefit.samples, fgRefit.count);
            bgMixture = fitMixture(bgRefit.samples, bgRefit.count);
          }
        }
      }

  } else {
    // The frame is already empty: opaque pixels are the subject.
    for (let i = 0; i < total; i += 1) {
      if (!hardBg[i]) {
        labels[i] = 1;
        seedSet.add(i);
      }
    }
  }

  // Shape pass: keep components with real subject evidence, fill holes.
  const component = new Int32Array(total).fill(-1);
  const queue = new Int32Array(total);
  const compArea: number[] = [];
  const compSeed: number[] = [];
  for (let start = 0; start < total; start += 1) {
    if (!labels[start] || component[start] !== -1) continue;
    const id = compArea.length;
    let head = 0;
    let tail = 0;
    let area = 0;
    let seeds = 0;
    component[start] = id;
    queue[tail++] = start;
    while (head < tail) {
      const i = queue[head++];
      area += 1;
      if (seedSet.has(i)) seeds += 1;
      const x = i % workW;
      const y = (i / workW) | 0;
      const neighbors = [
        x > 0 ? i - 1 : -1,
        x < workW - 1 ? i + 1 : -1,
        y > 0 ? i - workW : -1,
        y < workH - 1 ? i + workW : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || component[n] !== -1 || !labels[n]) continue;
        component[n] = id;
        queue[tail++] = n;
      }
    }
    compArea.push(area);
    compSeed.push(seeds);
  }
  let bestComp = -1;
  let bestScore = -1;
  for (let c = 0; c < compArea.length; c += 1) {
    const score = compArea[c] * (1 + compSeed[c]);
    if (score > bestScore) {
      bestScore = score;
      bestComp = c;
    }
  }
  if (bestComp !== -1) {
    const seedFloor = Math.max(1, compSeed[bestComp] * 0.12);
    for (let i = 0; i < total; i += 1) {
      const c = component[i];
      if (c === -1) continue;
      const keep = c === bestComp || compSeed[c] >= seedFloor;
      if (!keep) labels[i] = 0;
    }
    // Fill interior holes: flood background from the frame, flip what is left.
    const outside = new Uint8Array(total);
    let head = 0;
    let tail = 0;
    for (let i = 0; i < total; i += 1) {
      const x = i % workW;
      const y = (i / workW) | 0;
      const onEdge = x === 0 || y === 0 || x === workW - 1 || y === workH - 1;
      if (onEdge && !labels[i] && !outside[i]) {
        outside[i] = 1;
        queue[tail++] = i;
      }
    }
    while (head < tail) {
      const i = queue[head++];
      const x = i % workW;
      const y = (i / workW) | 0;
      const neighbors = [
        x > 0 ? i - 1 : -1,
        x < workW - 1 ? i + 1 : -1,
        y > 0 ? i - workW : -1,
        y < workH - 1 ? i + workW : -1,
      ];
      for (const n of neighbors) {
        if (n < 0 || outside[n] || labels[n]) continue;
        outside[n] = 1;
        queue[tail++] = n;
      }
    }
    for (let i = 0; i < total; i += 1) {
      if (!labels[i] && !outside[i]) labels[i] = 1;
    }
  }

  // Feathered matte: two box passes give the boundary a soft ramp.
  const alpha = new Float32Array(total);
  for (let i = 0; i < total; i += 1) alpha[i] = labels[i] ? 255 : 0;
  const scratch = new Float32Array(total);
  for (let pass = 0; pass < 2; pass += 1) {
    for (let y = 0; y < workH; y += 1) {
      for (let x = 0; x < workW; x += 1) {
        let sum = 0;
        let n = 0;
        for (let dx = -1; dx <= 1; dx += 1) {
          const xx = x + dx;
          if (xx < 0 || xx >= workW) continue;
          sum += alpha[y * workW + xx];
          n += 1;
        }
        scratch[y * workW + x] = sum / n;
      }
    }
    for (let y = 0; y < workH; y += 1) {
      for (let x = 0; x < workW; x += 1) {
        let sum = 0;
        let n = 0;
        for (let dy = -1; dy <= 1; dy += 1) {
          const yy = y + dy;
          if (yy < 0 || yy >= workH) continue;
          sum += scratch[yy * workW + x];
          n += 1;
        }
        alpha[y * workW + x] = sum / n;
      }
    }
  }

  const maskCanvas = document.createElement("canvas");
  maskCanvas.width = workW;
  maskCanvas.height = workH;
  const maskCtx = maskCanvas.getContext("2d");
  if (!maskCtx) throw new Error("Your browser could not create a canvas for this image.");
  const maskImage = maskCtx.createImageData(workW, workH);
  for (let i = 0; i < total; i += 1) {
    maskImage.data[i * 4] = 255;
    maskImage.data[i * 4 + 1] = 255;
    maskImage.data[i * 4 + 2] = 255;
    maskImage.data[i * 4 + 3] = Math.round(alpha[i]);
  }
  maskCtx.putImageData(maskImage, 0, 0);

  context.globalCompositeOperation = "destination-in";
  context.drawImage(maskCanvas, 0, 0, sourceWidth, sourceHeight);
  context.globalCompositeOperation = "source-over";
  return canvas;
}
