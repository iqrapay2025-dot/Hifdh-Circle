# HifdhCircle

A responsive Qur’an memorisation companion focused on personal Hifdh, transparent Muraja’ah scheduling, and trusted private circles.

## Run & Operate

- `pnpm --filter @workspace/api-server run dev` — run the API server (managed workflow supplies `PORT`, currently 8080)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages; artifact builds require their managed `PORT` and `BASE_PATH`
- `PORT=21765 BASE_PATH=/ pnpm --filter @workspace/hifdhcircle run build` — standalone frontend production-build check
- `pnpm --filter @workspace/api-spec run codegen` — regenerate API hooks and Zod schemas from the OpenAPI spec
- `pnpm --filter @workspace/db run push` — push DB schema changes (dev only)
- Required env: `DATABASE_URL` — Postgres connection string; `PRIVATE_OBJECT_DIR` — private App Storage object directory

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- API: Express 5
- DB: PostgreSQL + Drizzle ORM
- Validation: Zod (`zod/v4`), `drizzle-zod`
- API codegen: Orval (from OpenAPI spec)
- Build: esbuild for the API, Vite for the web app

## Where things live

- Web routes, pages and shared UI: `artifacts/hifdhcircle/src`; global theme and styles: `artifacts/hifdhcircle/src/index.css`.
- API route handlers and request middleware: `artifacts/api-server/src/routes` and `artifacts/api-server/src/lib`.
- Database schema and connection: `lib/db/src`; database changes are not needed for the in-memory rate limits.
- API source of truth: `lib/api-spec/openapi.yaml`; generated Zod schemas and client hooks live in `lib/api-zod` and `lib/api-client-react`.
- Product requirements and release evidence: `docs/prd-audit.md`; demo and submission guidance: `docs/demo-rehearsal.md` and `docs/submission-notes.md`.

## Architecture decisions

- Qur’anic Arabic and translations come from the configured source providers; the app does not generate or persist Qur’anic text.
- Private learner history, notes and recordings stay separate from explicitly shared passage feedback; sharing is narrow and revocable.
- Review outcomes are learner self-assessments. Review intervals are adjustable aids, not objective memory scores or religious rulings.
- Browser API requests use Clerk’s session cookies; do not add bearer-token handling to this web client.
- The current Quran/report rate limits are process-local best-effort controls, not shared quotas across serverless instances.

## Product

The public homepage leads into Clerk sign-in and onboarding. Learners create Ayah- or Madani Mushaf-page-based plans within a selected Surah, read source verses by Ayah or grouped Madani Mushaf page, mark explicit tasks as memorised, revise with Strong / Needs practice / Weak outcomes, and join private circles with individually opted-in progress summaries.

- Web app: `artifacts/hifdhcircle`, root preview.
- Contract: `lib/api-spec/openapi.yaml`; regenerate with the command above after changes.
- Qur’an source adapter: `artifacts/api-server/src/lib/quran.ts`.
- Scheduler tests: `node --experimental-strip-types --test artifacts/api-server/src/lib/scheduler.test.ts`.
- Text comes live from quran.ai MCP, Uthmani Hafs; translation is Abdel Haleem. Chapter metadata comes from QUL; selectable reciter audio and Madani Mushaf page boundaries come from Quran.com, with Alafasy as the default reciter. Page ranges stay within the selected Surah and resolve to source-backed Ayah ranges for reading, memorisation and revision. Source text is never edited or stored in the database.
- QUL integration uses the verified live `/api/v1/chapters` endpoint, with one-hour in-memory metadata caching. Its base `/api/v1` returns 404 and its public documentation still describes the broader API as coming soon; do not infer endpoint availability from either alone.
- Review defaults are adjustable study aids, not religious or universal pedagogical claims.
- Learners may attach one private audio recording and learner-authored passage notes to an explicitly shared passage. Only the learner and accepted reviewer can access that share; removing a recording deletes the app link and object, and revocation immediately blocks reviewer playback. One-to-one review sessions require an active accepted feedback relationship; circle sessions include current members, and every invitee confirms or declines. Session details never expose private progress. Weekly assessor reviews are manual, private drafts built only from selected active shared passages; learners see only published reports. Learners can print/save a published review as PDF. Revoking any passage in a report immediately removes assessor access to that report while preserving the learner's published history. In-app notices are sent for published reviews and learner passage notes or recordings; no email is sent. Personal revision notes and full learning history remain private. Reports are stored for manual operator review, without automated notification. The private report queue is at `/admin/reports`; server access is allowlisted through the comma-separated `ADMIN_USER_IDS` environment variable and fails closed when unset. Configure Clerk IDs separately in development and production. The queue exposes report reference/message and review state only, not learner plans, notes or progress.
- User audio lives in private App Storage. The API stores only an object path and safe metadata, validates the actual uploaded file and duration, checks the current learner/reviewer relationship on every playback request, and removes expired unfinished uploads every five minutes. Never return a storage URL or object path in normal API responses.
- Review-session date-times are stored as instants plus the proposing learner's IANA time zone. Group participants are snapshotted when proposed, but current circle membership is rechecked for every read or response.
- Database row-level security policies exist as defence in depth. The server uses the database owner, so explicit authenticated ownership/membership checks remain essential.
- Legal pages describe the initial version; operator contact and a fuller data-deletion/support process must be established before a public release.
- Keep the existing React/Vite, Express, Clerk and PostgreSQL stack: the PRD's alternative stack is a recommendation, not an instruction to replace this project's database.
- PRD audit and verification evidence: `docs/prd-audit.md`. The under-four-minute demo and submission notes are in `docs/demo-rehearsal.md` and `docs/submission-notes.md`.
- SEO launch policy: keep previews and unconfigured builds noindex. Activate public indexing only after obtaining the verified production origin; never substitute a development domain. See `docs/seo.md`.
- Public Quran endpoints are limited to 1,200 requests per client IP per 15 minutes; authenticated report submissions are limited to 20 per user per hour. These in-memory controls reset on process restart and are not a substitute for a shared production rate-limit store.

## Buildathon submission constraints

- The supplied guide scores usefulness, reliability, demo clarity and creativity.
- Submit a live link, self-service judge sign-in instructions, a YouTube demo of at most four minutes, short product notes and a tool disclosure.
- The portal shows build week from 7 December 2026 06:00 to 14 December 2026 05:59; its timezone was not specified in the copied guide. Do not guess a local conversion.
- The user said 7 December 2026 is day one. Do not let optional recording or out-of-scope AI grading displace the core retention demo.

## User preferences

- Use the user's supplied Hifdh Circle calligraphy as the brand logo and favicon, without its paper background, recoloured to the website palette.
- Preserve the supplied calligraphy rather than generatively redrawing the lettering. Use the light variant on forest backgrounds so the artwork remains readable.
- Use the user's supplied animated calligraphy as the loading indicator, recoloured to the brand palette with the paper background removed. Show it only while authentication or page data is loading, and use a still version when reduced motion is requested.

## Gotchas

_Populate as you build — sharp edges, "always run X before Y" rules._

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
