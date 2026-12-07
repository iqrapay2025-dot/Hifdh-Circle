import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canProposeIndividualReview,
  canRespondToReviewSession,
  currentCircleParticipantIds,
  deriveReviewSessionStatus,
  effectiveReviewSessionStatus,
  validateReviewSessionTimeZone,
  validateReviewSessionWindow,
} from "./review-session-policy.ts";

test("session confirmation waits for every recipient and stops when someone declines", () => {
  assert.equal(deriveReviewSessionStatus(["confirmed", "pending"]), "pending");
  assert.equal(deriveReviewSessionStatus(["confirmed", "confirmed"]), "confirmed");
  assert.equal(deriveReviewSessionStatus(["confirmed", "declined"]), "declined");
});

test("past is derived without overwriting cancelled or declined states", () => {
  const now = new Date("2026-12-07T12:00:00.000Z");
  assert.equal(effectiveReviewSessionStatus("confirmed", "2026-12-07T11:00:00.000Z", now), "past");
  assert.equal(effectiveReviewSessionStatus("pending", "2026-12-07T13:00:00.000Z", now), "pending");
  assert.equal(effectiveReviewSessionStatus("cancelled", "2026-12-07T11:00:00.000Z", now), "cancelled");
  assert.equal(effectiveReviewSessionStatus("declined", "2026-12-07T11:00:00.000Z", now), "declined");
});

test("session window requires a future start and lasts 15 minutes to three hours", () => {
  const now = new Date("2026-12-07T12:00:00.000Z");
  assert.doesNotThrow(() => validateReviewSessionWindow("2026-12-07T13:00:00.000Z", "2026-12-07T13:45:00.000Z", now));
  assert.throws(() => validateReviewSessionWindow("2026-12-07T11:00:00.000Z", "2026-12-07T11:45:00.000Z", now), /future/);
  assert.throws(() => validateReviewSessionWindow("2026-12-07T13:00:00.000Z", "2026-12-07T13:10:00.000Z", now), /15 minutes/);
  assert.throws(() => validateReviewSessionWindow("2026-12-07T13:00:00.000Z", "2026-12-07T16:01:00.000Z", now), /3 hours/);
});

test("session time zones must be valid IANA names", () => {
  assert.doesNotThrow(() => validateReviewSessionTimeZone("Africa/Lagos"));
  assert.throws(() => validateReviewSessionTimeZone("Not/A_Timezone"), /valid time zone/);
});

test("one-to-one proposals require either side of an accepted, active relationship", () => {
  const acceptedShare = { owner_id: "learner", reviewer_id: "teacher", revoked: false };
  assert.equal(canProposeIndividualReview(acceptedShare, "learner"), true);
  assert.equal(canProposeIndividualReview(acceptedShare, "teacher"), true);
  assert.equal(canProposeIndividualReview(acceptedShare, "stranger"), false);
  assert.equal(canProposeIndividualReview({ ...acceptedShare, reviewer_id: null }, "learner"), false);
  assert.equal(canProposeIndividualReview({ ...acceptedShare, revoked: true }, "teacher"), false);
});

test("circle sessions include unique current members and reject non-members", () => {
  const members = [{ userId: "host" }, { userId: "learner" }, { userId: "learner" }];
  assert.deepEqual(currentCircleParticipantIds(members, "host"), ["host", "learner"]);
  assert.equal(currentCircleParticipantIds(members, "outsider"), null);
});

test("only a current invited participant can confirm before a session begins", () => {
  const now = new Date("2026-12-07T12:00:00.000Z");
  const base = {
    status: "pending" as const,
    startsAt: "2026-12-07T13:00:00.000Z",
    isParticipant: true,
    isCurrentMember: true,
    now,
  };
  assert.equal(canRespondToReviewSession(base), true);
  assert.equal(canRespondToReviewSession({ ...base, isParticipant: false }), false);
  assert.equal(canRespondToReviewSession({ ...base, isCurrentMember: false }), false);
  assert.equal(canRespondToReviewSession({ ...base, status: "confirmed" }), false);
  assert.equal(canRespondToReviewSession({ ...base, startsAt: "2026-12-07T11:00:00.000Z" }), false);
});
