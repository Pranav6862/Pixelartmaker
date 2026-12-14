# Cloudflare aggregate usage counter

This separate Worker is appropriate because the site uses Next.js static export and Cloudflare Pages (`out/`); static pages cannot host a database-writing route. The browser sends a fire-and-forget request to this Worker only after a completed output is produced.

## One-time Cloudflare setup (manual; no deployment performed)

1. From `usage-counter/`, create D1: `npx wrangler d1 create pixelartmaker-usage`. Put the returned ID in `wrangler.toml` in place of `REPLACE_WITH_CREATED_D1_DATABASE_ID`.
2. Set `PUBLIC_ORIGIN` in `wrangler.toml` to the exact production Pages/site origin (scheme + host, no path).
3. Apply the schema to the created database: `npx wrangler d1 migrations apply pixelartmaker-usage --remote`.
4. Create a long random stats read token, then set it as a Worker secret: `npx wrangler secret put STATS_TOKEN`.
5. Deploy the Worker: `npx wrangler deploy`. Record the Worker URL.
6. Configure the Pages build environment variable `NEXT_PUBLIC_USAGE_COUNTER_URL` to the Worker URL plus `/increment`, then rebuild/redeploy the static site. This URL is public by design; it is not a credential.
7. In GitHub repository **Settings → Secrets and variables → Actions**, set variable `USAGE_STATS_URL` to the Worker URL plus `/stats`, and secret `USAGE_STATS_TOKEN` to the same token as `STATS_TOKEN`. Grant workflow write permission if repository policy requires it.
8. Run **Update tool usage statistics** manually once to populate the README section from D1.
9. Configure a Cloudflare rate-limiting/WAF rule for the Worker `/increment` route (for example, a modest per-IP request threshold with a short block window). This edge mitigation is not an analytics feature and the Worker stores no IP or request history. Keep `/stats` out of public access; its bearer token is required.

The D1 primary-key upsert increments atomically; only one aggregate row per allowlisted tool is stored. No event-level rows, uploaded content, file names, IP addresses, cookies, or visitor identifiers are written by this code. Worker stats access is authenticated; browser increment calls require the exact configured Origin, small `text/plain` JSON and one allowlisted identifier. Failed service calls have no effect on editor/export flows.

The scheduled GitHub Action runs daily at 03:17 UTC and is also manually dispatchable. It retrieves totals only when invoked, edits only the delimited statistics section and stages only `README.md`; unchanged totals produce no commit. Before the endpoint and token are configured, scheduled runs now exit successfully with a notice instead of creating a daily failure; a manual run reports the missing configuration. Once configured, service or data errors still fail visibly. Failed Action runs do not alter D1, so a later successful run reads the accumulated totals.

## Local checks

Apply the migration to local D1 and run the Worker with Wrangler if available. Test `/increment` with the configured Origin and one tool ID, then query `/stats` with the bearer token. Verify invalid IDs, extra JSON keys, wrong origins, and missing stats token are rejected. Do not use actual production credentials in local tests.
