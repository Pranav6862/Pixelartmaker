import assert from "node:assert/strict";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import worker from "../src/index.ts";

class MemoryD1 {
  values = new Map();
  prepare(sql) {
    return {
      bind: (...args) => ({ run: async () => {
        const tool = args[0];
        if (sql.startsWith("INSERT")) this.values.set(tool, (this.values.get(tool) || 0) + 1);
      } }),
      all: async () => ({ results: [...this.values].map(([tool, total]) => ({ tool, total })) }),
    };
  }
}
const db = new MemoryD1();
const env = { DB: db, PUBLIC_ORIGIN: "https://pixelartmaker.example", STATS_TOKEN: "test-only" };
const post = (body, extra = {}) => new Request("https://counter.example/increment", {
  method: "POST", headers: { origin: env.PUBLIC_ORIGIN, "content-type": "text/plain;charset=UTF-8", ...extra }, body,
});
for (let i = 0; i < 100; i++) await Promise.all(Array.from({ length: 20 }, () => worker.fetch(post('{"tool":"image_compression"}'), env)));
assert.equal(db.values.get("image_compression"), 2000, "atomic UPSERT simulation should retain all concurrent increments");
assert.equal((await worker.fetch(post('{"tool":"not-a-tool"}'), env)).status, 400);
assert.equal((await worker.fetch(post('{"tool":"pixel_art","extra":"x"}'), env)).status, 400);
assert.equal((await worker.fetch(post("x".repeat(100)), env)).status, 413);
assert.equal((await worker.fetch(new Request("https://counter.example/increment", { method: "POST", headers: { origin: "https://attacker.example", "content-type": "text/plain" }, body: '{"tool":"pixel_art"}' }), env)).status, 403);
assert.equal((await worker.fetch(new Request("https://counter.example/stats"), env)).status, 401);
const stats = await worker.fetch(new Request("https://counter.example/stats", { headers: { authorization: "Bearer test-only" } }), env);
assert.equal(stats.status, 200);
assert.equal((await stats.json()).image_compression, 2000);

const dir = await mkdtemp(path.join(tmpdir(), "usage-readme-"));
try {
  const readmePath = path.join(dir, "README.md");
  const before = "# Example\n\nUnrelated prose remains exactly the same.\n\n<!-- TOOL_USAGE_STATS:START -->\nold section\n<!-- TOOL_USAGE_STATS:END -->\n";
  await writeFile(readmePath, before);
  const server = await import("node:http").then(({ createServer }) => createServer((req, res) => {
    assert.equal(req.headers.authorization, "Bearer test-token");
    res.writeHead(200, { "content-type": "application/json" });
    res.end(JSON.stringify(Object.fromEntries(["pixel_art", "pixel_art_3d", "image_compression", "image_resize", "image_conversion", "image_crop", "favicon_generation", "pdf_conversion", "pdf_compression", "pdf_merge", "pdf_extraction"].map((key) => [key, 5]))));
  }));
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const url = `http://127.0.0.1:${server.address().port}/stats`;
  const script = new URL("./update-readme.mjs", import.meta.url);
  const env = { ...process.env, USAGE_STATS_URL: url, USAGE_STATS_TOKEN: "test-token", README_PATH: readmePath };
  const run = () => new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [script.pathname], { env, stdio: "pipe" });
    let stderr = ""; child.stderr.setEncoding("utf8").on("data", (chunk) => { stderr += chunk; });
    child.on("error", reject); child.on("close", (code) => resolve({ code, stderr }));
  });
  const first = await run();
  assert.equal(first.code, 0, first.stderr);
  const updated = await readFile(readmePath, "utf8");
  assert(updated.startsWith("# Example\n\nUnrelated prose remains exactly the same."));
  assert(updated.includes("| Pixel Art Maker | 5 |"));
  const second = await run();
  assert.equal(second.code, 0, second.stderr);
  assert.equal(await readFile(readmePath, "utf8"), updated, "unchanged stats must not rewrite README");
  server.close();
} finally { await rm(dir, { recursive: true, force: true }); }
console.log("Usage counter checks passed: allowlist, validation, 2,000 concurrent simulated increments, authenticated stats, README scope and no-op refresh.");
