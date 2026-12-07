import { BufferGeometry, Float32BufferAttribute } from "three";

/** Build closed voxel cells with shared coplanar caps and exterior-only walls. */
export function createVoxelSurface(
  width: number,
  height: number,
  cellSize: number,
  depth: number,
  solid: Uint8Array,
  colors: Uint8Array,
): BufferGeometry {
  const positions: number[] = [];
  const vertexColors: number[] = [];
  const zFront = depth / 2;
  const zBack = -depth / 2;
  const face = (points: number[][], rgb: number[]) => {
    for (const index of [0, 1, 2, 0, 2, 3]) {
      positions.push(...points[index]);
      vertexColors.push(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
    }
  };
  const isSolid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && solid[y * width + x] === 1;
  const xyz = (x: number, y: number, z: number) => [(x - width / 2) * cellSize, (height / 2 - y) * cellSize, z];
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (!solid[i]) continue;
    const rgb = [colors[i * 4], colors[i * 4 + 1], colors[i * 4 + 2]];
    const p = (dx: number, dy: number, z: number) => xyz(x + dx, y + dy, z);
    // CCW viewed from outside: front +Z, back -Z.
    face([p(0, 0, zFront), p(1, 0, zFront), p(1, 1, zFront), p(0, 1, zFront)], rgb);
    face([p(0, 0, zBack), p(0, 1, zBack), p(1, 1, zBack), p(1, 0, zBack)], rgb);
    if (!isSolid(x, y - 1)) face([p(0, 0, zBack), p(1, 0, zBack), p(1, 0, zFront), p(0, 0, zFront)], rgb);
    if (!isSolid(x + 1, y)) face([p(1, 0, zBack), p(1, 1, zBack), p(1, 1, zFront), p(1, 0, zFront)], rgb);
    if (!isSolid(x, y + 1)) face([p(1, 1, zBack), p(0, 1, zBack), p(0, 1, zFront), p(1, 1, zFront)], rgb);
    if (!isSolid(x - 1, y)) face([p(0, 1, zBack), p(0, 0, zBack), p(0, 0, zFront), p(0, 1, zFront)], rgb);
  }
  const geometry = new BufferGeometry();
  geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
  geometry.setAttribute("color", new Float32BufferAttribute(vertexColors, 3));
  geometry.computeVertexNormals();
  return geometry;
}
