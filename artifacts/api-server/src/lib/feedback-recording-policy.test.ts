import { test } from "node:test";
import assert from "node:assert/strict";
import {
  canPlayFeedbackRecording,
  canUploadFeedbackRecording,
  parseAudioRange,
  recordingContentDisposition,
  sanitizeRecordingFileName,
  validateFeedbackRecordingMetadata,
} from "./feedback-recording-policy.ts";

test("only the owner uploads and only active share participants can play", () => {
  const share = { owner_id: "learner", reviewer_id: "teacher", revoked: false };
  assert.equal(canUploadFeedbackRecording(share, "learner"), true);
  assert.equal(canUploadFeedbackRecording(share, "teacher"), false);
  assert.equal(canPlayFeedbackRecording(share, "learner"), true);
  assert.equal(canPlayFeedbackRecording(share, "teacher"), true);
  assert.equal(canPlayFeedbackRecording(share, "stranger"), false);
  assert.equal(canPlayFeedbackRecording({ ...share, revoked: true }, "learner"), true);
  assert.equal(canPlayFeedbackRecording({ ...share, revoked: true }, "teacher"), false);
  assert.equal(canPlayFeedbackRecording({ ...share, reviewer_id: null }, "teacher"), false);
});

test("audio metadata accepts supported files within size and duration limits", () => {
  assert.equal(validateFeedbackRecordingMetadata({ contentType: "audio/webm;codecs=opus", sizeBytes: 1024, durationSeconds: 900 }), "audio/webm");
  assert.throws(() => validateFeedbackRecordingMetadata({ contentType: "application/pdf", sizeBytes: 1024, durationSeconds: 10 }), /audio file/);
  assert.throws(() => validateFeedbackRecordingMetadata({ contentType: "audio/mpeg", sizeBytes: 25 * 1024 * 1024 + 1, durationSeconds: 10 }), /25 MB/);
  assert.throws(() => validateFeedbackRecordingMetadata({ contentType: "audio/mpeg", sizeBytes: 1024, durationSeconds: 901 }), /15 minutes/);
});

test("single byte ranges support starts, open ends and suffix seeks", () => {
  assert.deepEqual(parseAudioRange(undefined, 100), { kind: "none" });
  assert.deepEqual(parseAudioRange("bytes=10-19", 100), { kind: "range", start: 10, end: 19 });
  assert.deepEqual(parseAudioRange("bytes=90-", 100), { kind: "range", start: 90, end: 99 });
  assert.deepEqual(parseAudioRange("bytes=-12", 100), { kind: "range", start: 88, end: 99 });
  assert.deepEqual(parseAudioRange("bytes=0-999", 100), { kind: "range", start: 0, end: 99 });
  assert.deepEqual(parseAudioRange("bytes=100-", 100), { kind: "invalid" });
  assert.deepEqual(parseAudioRange("bytes=1-2,4-5", 100), { kind: "invalid" });
});

test("recording filenames cannot inject paths or response headers", () => {
  assert.equal(sanitizeRecordingFileName("../../voice?.mp3"), ".._.._voice_.mp3");
  assert.equal(sanitizeRecordingFileName(""), "recitation-audio");
  assert.equal(recordingContentDisposition('تلاوة "practice".mp3'), 'inline; filename="_____ _practice_.mp3"; filename*=UTF-8\'\'%D8%AA%D9%84%D8%A7%D9%88%D8%A9%20_practice_.mp3');
});
