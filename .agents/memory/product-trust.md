---
name: Product scope and trust
description: HifdhCircle’s product direction and content integrity constraints from the supplied PRD.
---

HifdhCircle serves individual learners and small, trusted memorisation circles. Its differentiation is the connected retention workflow, not being a general-purpose reader or school-management system.

**Why:** The user supplied a retention-centred PRD and asked to build the website from it.

**How to apply:** Keep new memorisation distinct from revision outcomes, prioritise weak portions without erasing memorised status, and preserve review history. Circles remain private with explicit progress-sharing consent.

Plans may change Surah and Ayah range before any portion is memorised. Once a plan has completed sessions, keep its passage identity fixed; deleting the plan removes future plan sessions but preserves memorisation records, revision outcomes, notes, and assessor shares.

**Why:** Replacing a completed plan’s Surah would relabel old tasks and damage the learner’s history; the user asked learners to be able to change or delete a plan.

**How to apply:** Enforce the passage lock in the API as well as the UI, explain the reason, and make deletion consequences explicit before confirmation.

Never generate, paraphrase, normalise, or manually substitute Qur’anic Arabic. If source retrieval fails, display an error rather than reconstructed text.

**Why:** The PRD makes Qur’anic text integrity a release blocker.

**How to apply:** Preserve exact source text and identifiers, separate learning data from content, and verify representative source responses when changing the reader or its adapters.

## Visual representation

Use Muslim-centered imagery across genders on the website and project deck. Include men as well as women; ensure women shown have their hair covered with hijab or khimar, and do not use Christian imagery.

**Why:** The user explicitly requested this visual direction for HifdhCircle.

**How to apply:** Review existing and generated photos before adding them to the website, deck, or related promotional assets; avoid women-only representation across the full set.

## Operator access

Provide a narrow report-review queue only; do not add a general user-management dashboard or operator access to learner plans, notes, progress, or full history. Review state may be reopened, and every admin action must be enforced server-side.

**Why:** The user chose the report-only console recommendation instead of a broad admin panel.

**How to apply:** Keep report access limited to an explicit, server-configured Clerk allowlist and only the report details needed for review.
