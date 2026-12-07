# HifdhCircle

A responsive Qur’an memorisation companion focused on personal Hifdh, transparent Muraja’ah scheduling, and trusted private circles.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (port 5000)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild (CJS bundle)

## Where things live

_Populate as you build — short repo map plus pointers to the source-of-truth file for DB schema, API contracts, theme files, etc._

## Architecture decisions

_Populate as you build — non-obvious choices a reader couldn't infer from the code (3-5 bullets)._

## Product

The public homepage leads into managed Clerk sign-in and onboarding. Learners create passage-based plans, mark explicit tasks as memorised, revise with Strong / Needs practice / Weak outcomes, and join private circles with individually opted-in progress summaries.

- Web app: `artifacts/hifdhcircle`, root preview.
- Contract: `lib/api-spec/openapi.yaml`; regenerate with the command above after changes.
- Qur’an source adapter: `artifacts/api-server/src/lib/quran.ts`.
- Scheduler tests: `node --experimental-strip-types --test artifacts/api-server/src/lib/scheduler.test.ts`.
- Text comes live from quran.ai MCP, Uthmani Hafs; translation is Abdel Haleem. Chapter metadata comes from QUL and Alafasy audio resources from Quran.com. Source text is never edited or stored in the database.
- QUL integration uses the verified live `/api/v1/chapters` endpoint, with one-hour in-memory metadata caching. Its base `/api/v1` returns 404 and its public documentation still describes the broader API as coming soon; do not infer endpoint availability from either alone.
- Review defaults are adjustable study aids, not religious or universal pedagogical claims.
- Recordings and consent-based teacher feedback are deferred. Reports are stored for manual operator review, without automated notification.
- Database row-level security policies exist as defence in depth. The server uses the database owner, so explicit authenticated ownership/membership checks remain essential.
- Legal pages describe the initial version; operator contact and a fuller data-deletion/support process must be established before a public release.

## User preferences

_Populate as you build — explicit user instructions worth remembering across sessions._

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
