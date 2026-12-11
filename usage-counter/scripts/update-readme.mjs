import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";

const [url, token] = [process.env.USAGE_STATS_URL, process.env.USAGE_STATS_TOKEN];
if (!url || !token) throw new Error("USAGE_STATS_URL and USAGE_STATS_TOKEN are required");
const response = await fetch(url, { headers: { authorization: `Bearer ${token}`, accept: "application/json" }, signal: AbortSignal.timeout(15_000) });
if (!response.ok) throw new Error(`Counter service returned HTTP ${response.status}`);
const totals = await response.json();
const labels = {
  pixel_art: "Pixel Art Maker", pixel_art_3d: "3D Converter", image_compression: "Image Compressor",
  image_resize: "Image Resizer", image_conversion: "Image Converter", image_crop: "Image Cropper",
  favicon_generation: "Favicon Generator", pdf_conversion: "PDF Converter", pdf_compression: "PDF Compressor",
  pdf_merge: "PDF Merger", pdf_extraction: "PDF Extraction",
};
for (const key of Object.keys(labels)) if (!Number.isSafeInteger(totals[key]) || totals[key] < 0) throw new Error(`Invalid total for ${key}`);
const begin = "<!-- TOOL_USAGE_STATS:START -->";
const end = "<!-- TOOL_USAGE_STATS:END -->";
const table = [begin, "## Tool Usage Statistics", "", "Aggregate successful tool operations. Each completed batch counts once per tool.", "", "| Tool | Total uses |", "| --- | ---: |", ...Object.entries(labels).map(([key, label]) => `| ${label} | ${totals[key].toLocaleString("en-US")} |`), end].join("\n");
const path = process.env.README_PATH || fileURLToPath(new URL("../../README.md", import.meta.url));
const readme = await readFile(path, "utf8");
const start = readme.indexOf(begin), finish = readme.indexOf(end);
if ((start < 0) !== (finish < 0) || (start >= 0 && finish < start)) throw new Error("README statistics markers are missing or malformed");
const updated = start < 0 ? `${readme.trimEnd()}\n\n${table}\n` : `${readme.slice(0, start)}${table}${readme.slice(finish + end.length)}`;
if (updated !== readme) await writeFile(path, updated);
