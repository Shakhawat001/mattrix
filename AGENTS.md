<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## This project

AppMetrics is a self-hosted, read-only metrics dashboard for Shopify app developers. Read `README.md` first, then `docs/ARCHITECTURE.md` and `docs/METRICS.md` (generated: `pnpm docs:metrics`).

- Check with `pnpm typecheck`, `pnpm lint` and `pnpm test`. Integration tests need `TEST_DATABASE_URL` (see `CONTRIBUTING.md`) and wipe that database.
- Money is cents. A figure with nothing to divide by is `null`, shown as n/a, never 0 or NaN.
- Days are `YYYY-MM-DD` strings in the dashboard's time zone (Settings, read with `readTimeZone` / `getTimeZone`). `lib/time-zone.ts` is the only place an instant becomes a day or a day becomes an instant (`dayIn`, `startOfDay`, `endOfDay`, `todayIn`); never `toISOString().slice(0, 10)` an instant or add 24 hours to a midnight, because a day can be 23 or 25 hours long. Arithmetic on the day strings stays in `lib/analytics/range.ts`. Show a moment with `formatDateTime(date, timeZone)`. The time zone is a required argument, so a missed call site fails `pnpm typecheck`.
- Anything that reads or changes data calls `requireSession()` itself. The proxy only checks that a cookie exists, and a layout is not a gate either (Next.js can render a page without its layouts), so pages read apps through `getApps()` / `requireVisibleApp()`, which check the session, and every page also calls `requireSession()`. The one exception is the MCP endpoint, `/api/mcp`: it checks its API token instead (`lib/mcp/auth.ts`), and its tools read only through `ctx.read()`, a read-only transaction (`lib/mcp/context.ts`).
- Raw SQL (`db.execute`) returns timestamps as text, because Drizzle turns the driver's date parsing off. Read them with `lib/db/timestamps.ts`.
- Rates such as churn and retention look at the shops that were there at the start of the range (`getRetention`), never at flows divided by a starting stock.
- Never print or log a token, a password or a session. The Partner API is read-only: queries, never mutations.
- Every chart color has one job, the same on every page (`app/globals.css`, `lib/analytics/series.ts`). The four `--series-N` hues mean which app and nothing else, in that order (an app keeps its color when others are filtered out); on an app's pages its single-measure charts wear its hue (`d.accent`). Gains are `FLOW.gain`, losses `FLOW.loss` (each with a soft step), and `FLOW.neutral` gray is neither. Never color a measure with an app hue or an app with green or red, and do not add a fifth app hue.
- `compose.coolify.yaml` is `compose.yaml` with Coolify's generated secrets. A change to one compose file goes into both.
- Plain, direct English in the UI, docs and commits. No em dashes.
