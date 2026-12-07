export function voxelOccupancyFromRgba(rgba: Uint8Array, cellCount: number): Uint8Array {
  const solid = new Uint8Array(cellCount);
  for (let i = 0; i < cellCount; i++) solid[i] = rgba[i * 4 + 3] > 128 ? 1 : 0;
  return solid;
}

export interface VoxelSurfaceData {
  positions: Float32Array;
  colors: Float32Array;
}

/** Build the closed boundary of a 2D occupancy grid extruded between two caps. */
export function createVoxelSurfaceData(
  width: number,
  height: number,
  cellSize: number,
  depth: number,
  solid: Uint8Array,
  sourceColors: Uint8Array,
): VoxelSurfaceData {
  const positions: number[] = [];
  const colors: number[] = [];
  const zFront = depth / 2;
  const zBack = -depth / 2;
  const toLinear = (value: number) => {
    const srgb = value / 255;
    return srgb <= 0.04045 ? srgb / 12.92 : ((srgb + 0.055) / 1.055) ** 2.4;
  };
  const face = (points: number[][], rgb: number[]) => {
    // Reverse the quad's perimeter so each triangle faces away from the solid.
    for (const index of [0, 3, 2, 0, 2, 1]) {
      positions.push(...points[index]);
      colors.push(...rgb);
    }
  };
  const isSolid = (x: number, y: number) => x >= 0 && y >= 0 && x < width && y < height && solid[y * width + x] === 1;
  const xyz = (x: number, y: number, z: number) => [(x - width / 2) * cellSize, (height / 2 - y) * cellSize, z];

  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = y * width + x;
    if (!solid[i]) continue;
    const colorOffset = i * 4;
    const rgb = [
      toLinear(sourceColors[colorOffset]),
      toLinear(sourceColors[colorOffset + 1]),
      toLinear(sourceColors[colorOffset + 2]),
    ];
    const p = (dx: number, dy: number, z: number) => xyz(x + dx, y + dy, z);
    // Cap and wall quads share this cell's source color on independent vertices.
    face([p(0, 0, zFront), p(1, 0, zFront), p(1, 1, zFront), p(0, 1, zFront)], rgb);
    face([p(0, 0, zBack), p(0, 1, zBack), p(1, 1, zBack), p(1, 0, zBack)], rgb);
    if (!isSolid(x, y - 1)) face([p(0, 0, zBack), p(1, 0, zBack), p(1, 0, zFront), p(0, 0, zFront)], rgb);
    if (!isSolid(x + 1, y)) face([p(1, 0, zBack), p(1, 1, zBack), p(1, 1, zFront), p(1, 0, zFront)], rgb);
    if (!isSolid(x, y + 1)) face([p(1, 1, zBack), p(0, 1, zBack), p(0, 1, zFront), p(1, 1, zFront)], rgb);
    if (!isSolid(x - 1, y)) face([p(0, 1, zBack), p(0, 0, zBack), p(0, 0, zFront), p(0, 1, zFront)], rgb);
  }
  return { positions: new Float32Array(positions), colors: new Float32Array(colors) };
}
