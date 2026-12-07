import assert from "node:assert/strict";
import test from "node:test";
import {
  canReadWeeklyReview,
  validateSharedPassageSelection,
  validateWeeklyRange,
  type WeeklyReviewShare,
} from "./weekly-review-policy.ts";

const active = (id: string): WeeklyReviewShare => ({
  id,
  owner_id: "learner",
  reviewer_id: "assessor",
  revoked: false,
});

test("weekly ranges must be valid dates covering exactly seven days", () => {
  assert.doesNotThrow(() => validateWeeklyRange("2026-12-07", "2026-12-13"));
  assert.throws(() => validateWeeklyRange("2026-02-30", "2026-03-08"), /valid start and end/);
  assert.throws(() => validateWeeklyRange("2026-12-07", "2026-12-14"), /exactly seven/);
});

test("reports only accept distinct active passages from one learner-assessor relationship", () => {
  const selected = validateSharedPassageSelection(["a", "b"], "learner", "assessor", [active("a"), active("b")]);
  assert.deepEqual(selected.map((share) => share.id), ["a", "b"]);
  assert.throws(() => validateSharedPassageSelection(["a", "a"], "learner", "assessor", [active("a")]), /different shared passages/);
  assert.throws(() => validateSharedPassageSelection(["other"], "learner", "assessor", [{ ...active("other"), owner_id: "other-learner" }]), /actively shared/);
  assert.throws(() => validateSharedPassageSelection(["a"], "learner", "assessor", [{ ...active("a"), revoked: true }]), /actively shared/);
});

test("learners only read published reports and assessors need every selected share active", () => {
  const base = { actorId: "learner", ownerId: "learner", reviewerId: "assessor", status: "draft" as const, selectedShares: [active("a")] };
  assert.equal(canReadWeeklyReview(base), false);
  assert.equal(canReadWeeklyReview({ ...base, status: "published" }), true);
  assert.equal(canReadWeeklyReview({ ...base, actorId: "assessor" }), true);
  assert.equal(canReadWeeklyReview({
    ...base,
    actorId: "assessor",
    selectedShares: [active("a"), { ...active("b"), revoked: true }],
  }), false);
  assert.equal(canReadWeeklyReview({ ...base, actorId: "stranger", status: "published" }), false);
});
