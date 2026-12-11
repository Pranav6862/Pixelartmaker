const TOOLS = [
  "pixel_art", "pixel_art_3d", "image_compression", "image_resize",
  "image_conversion", "image_crop", "favicon_generation", "pdf_conversion",
  "pdf_compression", "pdf_merge", "pdf_extraction",
] as const;
type Tool = (typeof TOOLS)[number];
interface D1Database {
  prepare(query: string): {
    bind(...values: unknown[]): { run(): Promise<unknown> };
    all<T>(): Promise<{ results: T[] }>;
  };
}
interface Env { DB: D1Database; PUBLIC_ORIGIN: string; STATS_TOKEN: string }

function json(body: unknown, status = 200, headers: HeadersInit = {}): Response {
  return new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...headers } });
}
function cors(origin: string): HeadersInit {
  return { "access-control-allow-origin": origin, "access-control-allow-methods": "POST, OPTIONS", "access-control-allow-headers": "content-type", "access-control-max-age": "86400", vary: "Origin" };
}
export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    const url = new URL(request.url);
    if (url.pathname === "/increment") {
      const origin = request.headers.get("origin");
      if (!origin || origin !== env.PUBLIC_ORIGIN) return json({ error: "forbidden" }, 403);
      const headers = cors(env.PUBLIC_ORIGIN);
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers });
      if (request.method !== "POST" || request.headers.get("content-type")?.split(";")[0] !== "text/plain") return json({ error: "invalid request" }, 415, headers);
      const length = Number(request.headers.get("content-length") || 0);
      if (length > 64) return json({ error: "invalid request" }, 413, headers);
      let data: unknown;
      try {
        const reader = request.body?.getReader();
        if (!reader) return json({ error: "invalid request" }, 400, headers);
        const chunks: Uint8Array[] = [];
        let size = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size > 64) { await reader.cancel(); return json({ error: "invalid request" }, 413, headers); }
          chunks.push(value);
        }
        const raw = new Uint8Array(size);
        let offset = 0;
        for (const chunk of chunks) { raw.set(chunk, offset); offset += chunk.byteLength; }
        data = JSON.parse(new TextDecoder().decode(raw));
      } catch { return json({ error: "invalid request" }, 400, headers); }
      if (!data || typeof data !== "object" || Array.isArray(data) || Object.keys(data).length !== 1 || !TOOLS.includes((data as { tool?: Tool }).tool as Tool)) return json({ error: "invalid tool" }, 400, headers);
      await env.DB.prepare("INSERT INTO usage_totals (tool, total) VALUES (?, 1) ON CONFLICT(tool) DO UPDATE SET total = total + 1").bind((data as { tool: Tool }).tool).run();
      return new Response(null, { status: 204, headers });
    }
    if (url.pathname === "/stats" && request.method === "GET") {
      if (!env.STATS_TOKEN || request.headers.get("authorization") !== `Bearer ${env.STATS_TOKEN}`) return json({ error: "unauthorized" }, 401);
      const rows = await env.DB.prepare("SELECT tool, total FROM usage_totals ORDER BY tool").all<{tool: Tool; total: number}>();
      const totals = Object.fromEntries(TOOLS.map((tool) => [tool, 0])) as Record<Tool, number>;
      for (const row of rows.results) if (TOOLS.includes(row.tool)) totals[row.tool] = row.total;
      return json(totals);
    }
    return json({ error: "not found" }, 404);
  },
};
