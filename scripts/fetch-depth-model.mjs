/**
 * Copy the optional AI depth model next to the site so it is served from our
 * own origin instead of huggingface.co.
 *
 * Why: the browser used to download the model straight from Hugging Face.
 * That host is unreliable on many networks (it fails outright on several
 * Indian connections with Safari's bare "Load failed"), which made the AI
 * depth toggle unusable even though the code was fine. Serving it from the
 * same origin removes the third-party network entirely.
 *
 * The file is split into parts under Cloudflare Pages' 25 MiB per-file limit,
 * the same approach as public/ffmpeg. Nothing is committed: this writes into
 * `out/`, which is gitignored, during the deploy build.
 *
 * Failing to download is not a build failure — the app falls back to the
 * remote copy, so a network hiccup can never break a deploy.
 */
import { createWriteStream } from "node:fs";
import { mkdir, stat } from "node:fs/promises";
import { Readable } from "node:stream";
import path from "node:path";

const MODEL_URL =
  process.env.DEPTH_MODEL_URL ||
  "https://huggingface.co/onnx-community/depth-anything-v2-small/resolve/main/onnx/model_quantized.onnx";

/** Per-file cap stays under Cloudflare Pages' 25 MiB limit. */
const PART_SIZE = 20 * 1024 * 1024;
/**
 * Two modes. `--public` runs from postinstall on CI and writes into public/, so
 * the file reaches the export whichever build command the host uses.
 * The default mode runs after `next build` and writes straight into out/.
 */
const publicMode = process.argv.includes("--public");
const OUT_DIR = path.join(process.cwd(), publicMode ? "public" : "out", "ort");
const PART_NAMES = ["depth-model.part0", "depth-model.part1", "depth-model.part2"];

async function exists(file) {
  try {
    const info = await stat(file);
    return info.size > 0;
  } catch {
    return false;
  }
}

async function main() {
  if (publicMode) {
    // Only on CI: a local `npm install` should never pull 27 MB.
    if (!process.env.CI) {
      console.log("[depth-model] local install; skipping (CI only).");
      return;
    }
  } else if (!(await exists(path.join(process.cwd(), "out", "index.html")))) {
    console.log("[depth-model] no static export found; skipping.");
    return;
  }
  await mkdir(OUT_DIR, { recursive: true });

  const first = path.join(OUT_DIR, PART_NAMES[0]);
  if (await exists(first)) {
    console.log("[depth-model] already present; skipping download.");
    return;
  }

  console.log(`[depth-model] downloading ${MODEL_URL}`);
  const response = await fetch(MODEL_URL, { redirect: "follow" });
  if (!response.ok || !response.body) {
    throw new Error(`HTTP ${response.status}`);
  }

  // Stream straight into part files, switching file at each boundary.
  let index = 0;
  let writtenInPart = 0;
  let total = 0;
  let sink = createWriteStream(path.join(OUT_DIR, PART_NAMES[index]), { flags: "w" });

  const source = Readable.fromWeb(response.body);

  // Manual write loop so a chunk can span the boundary between two parts.
  for await (const chunk of source) {
    total += chunk.length;
    let offset = 0;
    while (offset < chunk.length) {
      const room = PART_SIZE - writtenInPart;
      const take = Math.min(room, chunk.length - offset);
      const slice = chunk.subarray(offset, offset + take);
      if (!sink.write(slice)) {
        await new Promise((resolve) => sink.once("drain", resolve));
      }
      writtenInPart += take;
      offset += take;
      if (writtenInPart >= PART_SIZE) {
        sink.end();
        await new Promise((resolve) => sink.once("close", resolve));
        index += 1;
        if (index >= PART_NAMES.length) {
          throw new Error("model is larger than the expected number of parts");
        }
        writtenInPart = 0;
        sink = createWriteStream(path.join(OUT_DIR, PART_NAMES[index]), { flags: "w" });
      }
    }
  }
  sink.end();
  await new Promise((resolve) => sink.once("close", resolve));

  const size = (await stat(path.join(OUT_DIR, PART_NAMES[0]))).size;
  console.log(
    `[depth-model] wrote ${total.toLocaleString()} bytes into ${index + 1} part(s); first part ${(size / 1024 / 1024).toFixed(1)} MiB.`,
  );
}

main().catch((error) => {
  // Never fail a deploy over this: the app still works from the remote copy.
  console.warn(`[depth-model] skipped (${error instanceof Error ? error.message : error}).`);
});
