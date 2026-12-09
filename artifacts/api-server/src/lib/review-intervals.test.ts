import assert from "node:assert/strict";
import test from "node:test";
import { addReviewIntervalShortcut, normalizeReviewIntervals, parseReviewIntervalText } from "../../../../lib/api-zod/src/review-intervals.ts";

test("omitted day zero is prepended once before saving", () => {
  assert.deepEqual(parseReviewIntervalText("14, 30"), {
    valid: true,
    intervals: [0, 14, 30],
    normalizedText: "0, 14, 30",
  });
  assert.deepEqual(normalizeReviewIntervals([14, 30]), [0, 14, 30]);
  assert.deepEqual(normalizeReviewIntervals([0, 14, 30]), [0, 14, 30]);
});

test("accepts valid comma-separated increasing intervals", () => {
  assert.equal(parseReviewIntervalText("0, 14, 30").valid, true);
  assert.equal(parseReviewIntervalText("0, 1, 3, 7, 14, 30").valid, true);
});

test("rejects out-of-order, duplicate, negative, decimal and non-numeric intervals", () => {
  for (const input of [
    "0, 7, 3, 14",
    "0, 7, 7, 14",
    "-1, 7, 14",
    "0, 1.5, 7",
    "abc, 7, 14",
    "0,,7",
    "0, 7,",
  ]) {
    assert.equal(parseReviewIntervalText(input).valid, false, `Expected "${input}" to be rejected`);
  }
});

test("server normalization can prepend zero to one or more submitted days", () => {
  assert.deepEqual(normalizeReviewIntervals([14]), [0, 14]);
  assert.deepEqual(normalizeReviewIntervals([14, 30]), [0, 14, 30]);
});

test("14-day and 30-day shortcuts insert values once in sorted order", () => {
  assert.deepEqual(addReviewIntervalShortcut([0, 3, 7], 14), [0, 3, 7, 14]);
  assert.deepEqual(addReviewIntervalShortcut([0, 3, 7, 30], 14), [0, 3, 7, 14, 30]);
  assert.deepEqual(addReviewIntervalShortcut([0, 3, 7, 14], 30), [0, 3, 7, 14, 30]);
  assert.deepEqual(addReviewIntervalShortcut([0, 3, 7, 14, 30], 30), [0, 3, 7, 14, 30]);
});
