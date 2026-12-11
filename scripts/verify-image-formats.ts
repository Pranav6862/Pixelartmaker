import assert from "node:assert/strict";
import { encodeBmp, encodeGif, gifFrameCount, outputExtension, outputLabel } from "../lib/image-size-reducer.ts";
import { buildPngIco } from "../lib/favicon.ts";

const red = encodeBmp(1, 1, new Uint8ClampedArray([255, 0, 0, 255]));
const bytes = new Uint8Array(await red.arrayBuffer());
assert.equal(red.type, "image/bmp");
assert.equal(bytes[0], 0x42);
assert.equal(bytes[1], 0x4d);
assert.equal(new DataView(bytes.buffer).getUint32(2, true), bytes.length);
assert.equal(new DataView(bytes.buffer).getUint16(28, true), 24);
assert.deepEqual([...bytes.slice(54, 57)], [0, 0, 255]);
assert.equal(bytes[57], 0, "row padding is zeroed");
console.log("ok  BMP signature, 24-bit header, BGR pixel order and row padding");

const alpha = encodeBmp(1, 1, new Uint8ClampedArray([255, 0, 0, 0]));
assert.deepEqual([...new Uint8Array(await alpha.arrayBuffer()).slice(54, 57)], [255, 255, 255]);
console.log("ok  transparent BMP pixels flatten onto white");

assert.equal(outputExtension("image/bmp"), "bmp");
assert.equal(outputLabel("image/bmp"), "BMP");
assert.throws(() => encodeBmp(1, 1, new Uint8ClampedArray([0, 0, 0])), /Invalid pixel data/);
console.log("ok  BMP extension, output label and invalid input handling");

const gif = await encodeGif(2, 1, new Uint8ClampedArray([255, 0, 0, 255, 0, 255, 0, 255]), 16);
const gifBytes = new Uint8Array(await gif.arrayBuffer());
assert.equal(gif.type, "image/gif");
assert.equal(new TextDecoder().decode(gifBytes.subarray(0, 6)), "GIF89a");
assert.equal(await gifFrameCount(new File([gifBytes], "encoded.gif", { type: "image/gif" })), 1);
assert.equal(outputExtension("image/gif"), "gif");
assert.equal(outputLabel("image/gif"), "GIF");
console.log("ok  GIF encoder emits one valid, parseable still-image frame");

const pngs = new Map([16, 32, 48].map((size) => [size, new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, size])] as const));
const ico = buildPngIco([16, 32, 48], pngs);
const icoView = new DataView(ico.buffer);
assert.equal(icoView.getUint16(0, true), 0);
assert.equal(icoView.getUint16(2, true), 1);
assert.equal(icoView.getUint16(4, true), 3);
for (let index = 0; index < 3; index += 1) {
  const entry = 6 + index * 16;
  const size = [16, 32, 48][index];
  const offset = icoView.getUint32(entry + 12, true);
  const length = icoView.getUint32(entry + 8, true);
  assert.equal(ico[entry], size);
  assert.equal(ico[entry + 1], size);
  assert.ok(offset >= 6 + 3 * 16, "icon bytes start after the complete directory");
  assert.equal(length, 8);
  assert.deepEqual([...ico.subarray(offset, offset + 4)], [0x89, 0x50, 0x4e, 0x47]);
}
console.log("ok  favicon ICO directory offsets point to embedded PNG images");
