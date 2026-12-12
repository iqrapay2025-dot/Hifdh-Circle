# Ramadan Global Buildathon — HifdhCircle submission notes

## Requirements supplied by the builder

- Build week: Monday 7 December 2026 at 06:00 through Monday 14 December 2026 at 05:59, as displayed in the portal. The copied guide does not identify the display timezone; confirm it in the portal before converting the deadline.
- Submit a live link judges can open, independent sign-in instructions, a YouTube video no longer than four minutes (unlisted allowed), and short product notes.
- Judging: usefulness, whether it works, demo clarity and creativity.
- Build alone or in a team of up to four; start from a blank project when build week starts; disclose the tools used.
- Post one concise progress check-in each day in the portal or via `/checkin`. These notes do not post anything automatically.

## Short product description

HifdhCircle helps individual Qur’an learners and small, trusted groups connect memorisation with long-term revision. A learner creates a passage-based plan, reads source-provided Arabic with recitation audio, marks portions memorised and records revision outcomes. Transparent scheduling keeps weak portions visible without erasing their memorised status.

Private circles add continuing accountability through opt-in progress summaries. For focused support, a learner can invite one trusted reviewer to comment on one selected passage, then revoke access. Personal notes and full learning history are not exposed.

## Why it is useful

Learning plans, revision queues and chat-group accountability often live separately. HifdhCircle connects them into one clear next action: what to memorise, what to revise and what needs another practice session.

## Creative contribution

The contribution is the connected retention workflow and learner-controlled sharing, not a claim to have invented memorisation planners or groups. The app deliberately avoids AI grading, authority claims and public competition.

## Tools and sources to disclose

- Replit and Replit Agent for AI-assisted implementation, design and QA preparation.
- React, Vite, TypeScript, Tailwind CSS and accessible UI primitives.
- Express, PostgreSQL, Drizzle and managed Clerk authentication.
- quran.ai MCP for original Arabic and English translation retrieval, QUL’s chapter endpoint for Surah metadata, and Quran Foundation / Quran.com recitation resources.
- AI-generated illustrative photography, with no generated Qur’anic Arabic.
- User-supplied Finovate screenshot as visual inspiration only; no consulting branding, source code or watermark copied.

## Judge sign-in instructions

For an independently accessible submission, the final published app must allow the judge to:

1. Open the submitted live link and select **Start free**.
2. Sign in with the test accounts listed in the submission, or create an account with email and password. Complete any verification shown.
3. Save a display name and timezone, then open **New plan**.
4. Follow the demo’s Al-Mulk example or choose another range.

Prepare dedicated non-personal learner/reviewer accounts through normal sign-up on the **published site** before submitting. Provide their credentials only through the judge submission flow; do not put shared passwords in the public app, repository or these notes.

Development test identities and Preview data are not evidence that production accounts have been prepared.

## Day-one check-in draft

Built the core Hifdh → revision → private-circle workflow, added revocable passage-level feedback with private audio uploads, and added review sessions that each invitee confirms. Today I’m checking both roles and rehearsing the authenticated demo.

## Final submission checklist

- [ ] Publish and open the actual live link outside the workspace.
- [ ] Verify judge sign-up/sign-in without builder assistance.
- [ ] Rehearse the complete demo on the published site with dedicated non-personal data.
- [ ] Record the approximately 3:40 script in `docs/demo-rehearsal.md`.
- [ ] Upload to YouTube and check visibility/playback from another session.
- [ ] Include product notes, tool/source disclosures and final live/video links.
- [ ] Review the operator/privacy and domain-adviser gates in `docs/prd-audit.md`.
- [ ] Submit before the portal’s displayed deadline and confirm receipt.
