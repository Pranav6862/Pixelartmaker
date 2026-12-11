/** Build a standards-compliant ICO directory containing PNG-compressed icons. */
export function buildPngIco(sizes: readonly number[], images: ReadonlyMap<number, Uint8Array>): Uint8Array {
  if (sizes.length === 0 || sizes.length > 256) throw new Error("ICO files need between 1 and 256 images.");
  const entries = sizes.map((size) => {
    const png = images.get(size);
    if (!png || !Number.isInteger(size) || size < 1 || size > 256) throw new Error(`Missing or invalid ${size}px icon image.`);
    if (png.length < 8 || png[0] !== 0x89 || png[1] !== 0x50 || png[2] !== 0x4e || png[3] !== 0x47) {
      throw new Error(`The ${size}px icon is not a PNG image.`);
    }
    return { size, png };
  });

  const directoryLength = 6 + entries.length * 16;
  const totalLength = directoryLength + entries.reduce((total, entry) => total + entry.png.byteLength, 0);
  const ico = new Uint8Array(totalLength);
  const view = new DataView(ico.buffer);
  view.setUint16(0, 0, true); // Reserved
  view.setUint16(2, 1, true); // ICO type
  view.setUint16(4, entries.length, true);

  let dataOffset = directoryLength;
  entries.forEach(({ size, png }, index) => {
    const entryOffset = 6 + index * 16;
    ico[entryOffset] = size === 256 ? 0 : size;
    ico[entryOffset + 1] = size === 256 ? 0 : size;
    ico[entryOffset + 2] = 0; // Palette count (0 = no palette)
    ico[entryOffset + 3] = 0; // Reserved
    view.setUint16(entryOffset + 4, 1, true); // Color planes
    view.setUint16(entryOffset + 6, 32, true); // Bits per pixel
    view.setUint32(entryOffset + 8, png.byteLength, true);
    view.setUint32(entryOffset + 12, dataOffset, true);
    ico.set(png, dataOffset);
    dataOffset += png.byteLength;
  });
  return ico;
}
