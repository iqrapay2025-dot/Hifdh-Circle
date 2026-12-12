import assert from 'node:assert/strict';
import test from 'node:test';
import {
  addLocalCalendarDays,
  formatWeekEndLabel,
  isSevenDayInclusiveRange,
  localDateInputValue,
  weekEndDate,
} from './weekly-review-dates.ts';

test('date inputs preserve the local calendar date near midnight', () => {
  assert.equal(localDateInputValue(new Date(2026, 11, 17, 0, 15)), '2026-12-17');
  assert.equal(localDateInputValue(new Date(2026, 11, 17, 23, 45)), '2026-12-17');
});

test('week end is six local calendar days after week start', () => {
  assert.equal(weekEndDate('2026-12-12'), '2026-12-18');
  assert.equal(weekEndDate('2026-02-25'), '2026-03-03');
  assert.equal(addLocalCalendarDays('2026-03-07', 6), '2026-03-13');
  assert.equal(formatWeekEndLabel('2026-12-18'), 'Week ends Fri 18 Dec');
});

test('only the exact seven-day inclusive range is accepted', () => {
  assert.equal(isSevenDayInclusiveRange('2026-12-12', '2026-12-18'), true);
  assert.equal(isSevenDayInclusiveRange('2026-12-12', '2026-12-17'), false);
  assert.equal(isSevenDayInclusiveRange('2026-12-12', '2026-12-19'), false);
  assert.equal(isSevenDayInclusiveRange('2026-02-30', '2026-03-08'), false);
});
