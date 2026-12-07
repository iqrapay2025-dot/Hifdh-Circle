import { test } from "node:test";
import assert from "node:assert/strict";
import { canReadFeedback, canWriteFeedback, canWriteLearnerPassageNote } from "./feedback-policy.ts";

test("feedback is accessible only to its learner and accepted reviewer", () => {
  const share = { owner_id: "learner", reviewer_id: "teacher", revoked: false };
  assert.equal(canReadFeedback(share, "learner"), true);
  assert.equal(canReadFeedback(share, "teacher"), true);
  assert.equal(canReadFeedback(share, "stranger"), false);
  assert.equal(canWriteFeedback(share, "learner"), false);
  assert.equal(canWriteFeedback(share, "teacher"), true);
  assert.equal(canWriteFeedback(share, "stranger"), false);
  assert.equal(canWriteLearnerPassageNote(share, "learner"), true);
  assert.equal(canWriteLearnerPassageNote(share, "teacher"), false);
});
test("revocation immediately removes reviewer read and write access but retains learner history", () => {
  const share = { owner_id: "learner", reviewer_id: "teacher", revoked: true };
  assert.equal(canReadFeedback(share, "teacher"), false);
  assert.equal(canWriteFeedback(share, "teacher"), false);
  assert.equal(canReadFeedback(share, "learner"), true);
  assert.equal(canWriteLearnerPassageNote(share, "learner"), false);
});
test("an unclaimed invite does not give other learners or circle members access", () => {
  const share = { owner_id: "learner", reviewer_id: null, revoked: false };
  assert.equal(canReadFeedback(share, "circle-member"), false);
  assert.equal(canWriteFeedback(share, "circle-member"), false);
  assert.equal(canWriteLearnerPassageNote(share, "learner"), false);
});
