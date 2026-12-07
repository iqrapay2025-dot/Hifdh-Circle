import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_RECITER_ID, parseReciterPreference, parseRepeatPreference, shouldRepeatAyah } from './reader-audio.ts';

test('reciter preference accepts safe integer IDs and rejects invalid local values', () => {
  assert.equal(parseReciterPreference('7'), 7);
  assert.equal(parseReciterPreference('12'), 12);
  for (const value of [null, '', 'NaN', '1.5', '0', '-7', '10001']) {
    assert.equal(parseReciterPreference(value), DEFAULT_RECITER_ID);
  }
});

test('repeat preferences default safely and accept the four supported modes', () => {
  assert.equal(parseRepeatPreference(null), 'once');
  assert.equal(parseRepeatPreference('invalid'), 'once');
  assert.deepEqual(['once', 'twice', 'thrice', 'infinite'].map(parseRepeatPreference), ['once', 'twice', 'thrice', 'infinite']);
});

test('single, double and triple play counts repeat only up to the selected total', () => {
  assert.equal(shouldRepeatAyah('once', 1), false);
  assert.deepEqual([1, 2].map(count => shouldRepeatAyah('twice', count)), [true, false]);
  assert.deepEqual([1, 2, 3].map(count => shouldRepeatAyah('thrice', count)), [true, true, false]);
});

test('continuous repeat continues until playback is stopped by the listener', () => {
  for (const completed of [1, 2, 3, 1000]) assert.equal(shouldRepeatAyah('infinite', completed), true);
});
