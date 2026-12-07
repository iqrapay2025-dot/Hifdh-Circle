# HifdhCircle — PRD readiness audit

Source: user-supplied **MVP PRD v1.1, competitor updated**.
This is an evidence checklist, not a claim that a prototype guarantees a hackathon result.

## Functional requirements

| Requirement | Implementation | Evidence / remaining verification |
| --- | --- | --- |
| FR-01 Authentication | Managed Clerk sign-up, sign-in, recovery and sign-out | Two programmatic authenticated sessions verified. Normal sign-up/recovery and production provider setup still need a published-site check. |
| FR-02 Profile | Display name, timezone, study weekdays and review intervals | Server validates preferences. |
| FR-03 Qur’an content | All 114 Surahs from QUL; exact Arabic from quran.ai using Quran Foundation content | Read-only source comparison script covers short, long and opening-Ayah cases. |
| FR-04 Audio | Per-Ayah play, pause, replay, selectable reciter, configurable 1/2/3/infinite repeat and continuation | Reciter choices come from Quran.com; the selected reciter is credited, choice is stored on the device, and unavailable audio is not substituted. |
| FR-05 Planner | Valid range, daily target, start date, weekdays and optional completion date | Server rejects impossible deadlines rather than changing the selected pace. |
| FR-06 Plan display | Next planned portion, complete schedule, remaining range and progress | Historical completion records are retained on schedule edits. |
| FR-07 Memorisation | Explicit task completion, recorded range and timestamp | Task identity prevents stale requests from completing the next task accidentally. |
| FR-08 Revision generation | Initial revision task from memorised passage; configurable intervals | Exact duplicate active ranges are not recreated. |
| FR-09 Queue | Due, overdue and upcoming revisions | Africa/Lagos browser rehearsal verified the Weak follow-up date and persistent priority display. |
| FR-10 Outcomes | Strong, Needs practice and Weak, with private notes | Notes are returned only in the learner’s own history. |
| FR-11 Adaptive rules | Strong advances interval; practice/weak return tomorrow, weak high priority | Scheduler unit tests cover cycle, timezone and DST boundaries. |
| FR-12 Progress | Memorised count/ranges, revision outcomes, activity and upcoming work | No invented retention score or “AI accuracy” claims. |
| FR-13 Private circles | Create and join private groups | Membership and visibility are checked on the server. |
| FR-14 Invitations | Expiring codes, revocation/rotation, rate-limited joining | Two-account join/rotation/removal passed; previous code rejected and removed member denied. |
| FR-15 Circle progress | Display names; progress summaries only when opted in | Private notes, email and full history are excluded. |
| FR-16 Goals | Owner-editable weekly goal and target | Does not alter personal plans. |
| FR-17 Recording | Implemented as an optional, private recording attached to one passage; learner can preview, replace and remove it | App Storage, server-side type/size/duration validation, private playback authorization and expiry cleanup are implemented. Policy and persistence tests pass; a two-account browser rehearsal remains. |
| FR-18 Teacher feedback | Explicit, single-passage, single-reviewer invitation; text comments; optional recording; revocation | Earlier two-account rehearsal passed comments, revocation, retained history and blocked access/code reuse. Recording playback and scheduling still need a two-account Preview rehearsal. |
| FR-18a Scheduled reviews | One-to-one sessions for accepted feedback partners; circle classes for current members; each recipient confirms or declines | Session state, participant eligibility, timezone conversion and database persistence tests pass. Browser rehearsal remains. |
| FR-19 Reminders | Dashboard and queue indicators | No claim of email, push or background notifications. |
| FR-20 Reporting | Text/audio reports; circle-content reporting | Stored for manual operator review; no claim of automated resolution. |

## Acceptance and implementation boundaries

- Original Arabic is never generated, edited, normalised, seeded into the repository or written into learning records. Source failures remain errors.
- Teacher-sharing snapshots include only the selected range, learner display name, explicitly entered request message, comments on that share and an optional passage recording. Existing private notes, contact details, other plans, circles and full revision history are not shared.
- Recordings are uploaded to private App Storage, bound to the share in the database, and streamed only after a current owner/accepted-reviewer check. Revocation blocks subsequent reviewer playback; expired unfinished uploads are cleaned up automatically.
- Scheduled review details are limited to invited participants. Circle membership is rechecked when sessions are read or answered; progress sharing remains independent and opt-in.
- Reviewer invitations expire after seven days for acceptance and can be accepted by one different account. Accepted access continues until the learner revokes it.
- All learning and feedback endpoints require authentication; mutations check request origin. All user/circle/feedback/report tables have RLS enabled.
- The application’s database connection is the table owner. RLS is defence in depth, **not proof** that this connection cannot bypass policies. Explicit SQL ownership/membership checks and permission tests are essential.
- The PRD’s suggested Next.js/Supabase/Vercel stack is a recommendation, not the existing implementation: this project retains React/Vite, Express, managed Clerk and its existing PostgreSQL database. No database replacement or destructive data conversion was performed.
- Existing learning history is stored in per-learner JSON documents rather than migrating the project to the suggested fully normalised schema. The feedback table adds foreign keys, a range constraint and participant policy. Do not claim the proposed entity diagram was implemented verbatim.

## Content-provider review

Reviewed the live Quran Foundation developer terms and quran.ai source documentation.

- Arabic must remain unchanged, source and reciter credited, raw content must not be redistributed as a separate dataset.
- The app fetches Qur’anic text live and does not create a persistent or offline text copy. Quran.com recitation streams from the provider; optional learner recordings are separate private user uploads, not redistributed recitation content.
- QUL integration is limited to its verified live chapter endpoint, not every resource in its broader library.
- Direct Quran Foundation OAuth/application credentials were not introduced: the user explicitly requested quran.ai MCP and QUL. Product-owner confirmation of provider access and applicable resource permissions is still required before public release.
- References: <https://api-docs.quran.foundation/legal/developer-terms>, <https://mcp.quran.ai>, <https://qul.tarteel.ai/docs>.

## Honest release gates

1. **Previously passed in Preview:** an authenticated two-account rehearsal covering planning, reading at desktop/mobile widths, memorisation, Weak revision, private notes, text feedback/revocation, circle opt-in visibility, rotation/removal and schedule-history preservation. The new recording and session workflows have not yet had that browser rehearsal.
2. Run a two-account Preview rehearsal for recording upload/playback/revocation, one-to-one confirmation, and circle-member scheduling. Then rehearse the actual published URL with production accounts, including normal sign-up/recovery; Preview authentication/data do not establish production readiness.
3. Establish an operator identity, reachable support/privacy contact and an operational deletion/report-handling process. Do not invent a contact address or imply a staffed review team.
4. Have a qualified domain adviser check the workflow, Arabic display and opening/Bismillah conventions before a broad public launch.
5. The user supplied the Ramadan Global Buildathon rules: live link, independent judge sign-in, YouTube demo no longer than four minutes and short product/tooling notes. Confirm the portal deadline timezone and submit the final links; see `docs/submission-notes.md`.

## Completed verification

- Full workspace typecheck and production builds passed after the recording and scheduling changes.
- Focused scheduler, deadline, feedback-access, recording/session-policy, timezone, reader-range, audio-repeat and SEO metadata tests passed. The database persistence test verifies session responses and passage recording metadata across separate connections.
- Five representative source passages (53 Ayahs) matched exact Arabic and ordered references, including Al-Fatihah, a long Al-Baqarah range and At-Tawbah’s opening. A mapped audio URL returned a valid audio content type.
- The browser toggled Play/Pause successfully, but actual audible sound on the presentation device was not verified.
- The reciter selector now loads Quran.com’s live reciter list, remembers the selected reciter on-device, and requests that reciter’s own audio files. Reader playback repeat supports one, two or three total plays, or looping until paused; unit and source/audio endpoint checks cover the repeat rules and reciter switching.
- The isolated reciter integration check confirmed twelve choices, distinct playable audio for Alafasy and AbdulBaset, accurate credits and unchanged Arabic. A rapid five-passage source batch received one transient quran.ai 503; the same range succeeded in isolation. The reader preserves the text-integrity rule and offers a retry instead of substituted content, but upstream availability remains a launch dependency.
- A stale review replay returned 409 without creating a second history item. The original three memorised Ayahs remained after Weak.
- A reviewer could not change another learner’s plan, see their private note/history/email, or read/write a revoked feedback share.
- Recording tests reject non-owner uploads and ensure only the learner or currently accepted reviewer can play; revoked and unrelated users are denied. Playback is private, non-cacheable and supports byte-range requests.
- Scheduling tests cover both sides of an accepted reviewer relationship, current circle membership, recipient confirmations, declines, cancellation status, timezone conversion and persistent responses.
- Circle progress stayed hidden before opt-in and showed the expected three Ayahs after opt-in. Non-owner goal/rotation actions returned 403; removed-member access returned 404.
- Editing the daily target regenerated only pending sessions, preserving the completed task identity/date, memorised count, revision identity, review history and private note.
- Reader, dashboard and circle layouts were inspected at 390px without horizontal overflow or floating controls covering Arabic.
- A labelled circle-content report produced a successful recorded-for-review response. No public report-listing interface was added.

## Verification commands

```sh
pnpm run typecheck
node --experimental-strip-types --test artifacts/api-server/src/lib/*.test.ts artifacts/hifdhcircle/src/lib/*.test.ts artifacts/hifdhcircle/seo/*.test.ts
node scripts/verify-quran-source.mjs
```

The source comparison is read-only and prints identifiers/counts, never Qur’anic text. A matching source response checks transport/integrity, not scholarly certification or real-device listening.
