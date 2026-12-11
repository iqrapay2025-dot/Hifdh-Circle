import { test } from "node:test";
import assert from "node:assert/strict";
import { addDays, atLocalNine, generatePageTasks, generateTasks, localDate, nextReview } from "./scheduler.ts";

test("planner preserves exact ranges and only schedules chosen weekdays", () => {
  const tasks = generateTasks(1, 30, 3, "2026-12-07", [1, 3, 5]);
  assert.equal(tasks.length, 10);
  assert.deepEqual(tasks.map(t => [t.startAyah, t.endAyah]), Array.from({ length: 10 }, (_, i) => [i * 3 + 1, i * 3 + 3]));
  assert.ok(tasks.every(t => [1, 3, 5].includes(new Date(t.date + "T12:00:00Z").getUTCDay())));
});
test("planner rejects impossible dates and empty schedules", () => {
  assert.throws(() => generateTasks(1, 5, 2, "2026-02-30", [1]));
  assert.throws(() => generateTasks(5, 1, 2, "2026-12-07", [1]));
  assert.throws(() => generateTasks(1, 5, 2, "2026-12-07", []));
});
test("completion deadlines respect study days without changing the chosen daily target", () => {
  const tasks = generateTasks(1, 30, 3, "2026-12-07", [1, 3, 5], "2026-12-28");
  assert.equal(tasks.at(-1)!.date, "2026-12-28");
  assert.equal(tasks.length, 10);
  assert.throws(() => generateTasks(1, 30, 3, "2026-12-07", [1, 3, 5], "2026-12-27"), /after your target/);
  assert.throws(() => generateTasks(1, 30, 3, "2026-12-07", [1], "2027-02-30"), /valid completion date/);
  assert.throws(() => generateTasks(1, 30, 3, "2026-12-07", [1], ""), /valid completion date/);
  assert.equal(generateTasks(1, 30, 3, "2026-12-07", [1, 3, 5], null).length, 10);
});
test("page plans keep whole page boundaries in each scheduled session", () => {
  const pages = [
    { page: 2, startAyah: 1, endAyah: 3 },
    { page: 3, startAyah: 4, endAyah: 10 },
    { page: 4, startAyah: 11, endAyah: 12 },
  ];
  const tasks = generatePageTasks(pages, 2, 4, 2, "2026-12-07", [1, 3]);
  assert.deepEqual(tasks.map(task => [task.startPage, task.endPage, task.startAyah, task.endAyah]), [
    [2, 3, 1, 10],
    [4, 4, 11, 12],
  ]);
  assert.deepEqual(tasks.map(task => task.date), ["2026-12-07", "2026-12-09"]);
});
test("page planner rejects page ranges that are not present in the selected Surah", () => {
  const pages = [{ page: 2, startAyah: 1, endAyah: 3 }, { page: 4, startAyah: 4, endAyah: 8 }];
  assert.throws(() => generatePageTasks(pages, 2, 4, 1, "2026-12-07", [1]), /valid page range/);
  assert.throws(() => generatePageTasks(pages, 2, 2, 0, "2026-12-07", [1]), /pages per session/);
});
test("strong advances cycle while weak retains cycle and prioritises tomorrow", () => {
  const now = new Date("2026-12-07T23:30:00Z");
  const strong = nextReview("strong", 2, [0, 1, 3, 7, 14, 30], "Africa/Lagos", now);
  const weak = nextReview("weak", 2, [0, 1, 3, 7, 14, 30], "Africa/Lagos", now);
  assert.equal(strong.cycle, 3);
  assert.equal(strong.dueAt, "2026-12-15T08:00:00.000Z");
  assert.equal(weak.cycle, 2);
  assert.equal(weak.priority, "high");
  assert.equal(weak.dueAt, "2026-12-09T08:00:00.000Z");
});
test("needs practice retains cycle and schedules shorter followup", () => {
  const next = nextReview("needs_practice", 4, [0, 1, 3, 7, 14, 30], "America/New_York", new Date("2026-03-07T12:00:00Z"));
  assert.equal(next.cycle, 4);
  assert.equal(next.dueAt, "2026-03-08T13:00:00.000Z");
});
test("local dates and review hour handle timezone boundaries and DST", () => {
  assert.equal(localDate(new Date("2026-12-07T23:30:00Z"), "Africa/Lagos"), "2026-12-08");
  assert.equal(atLocalNine("2026-03-08", "America/New_York"), "2026-03-08T13:00:00.000Z");
  assert.equal(atLocalNine("2026-12-07", "Asia/Kolkata"), "2026-12-07T03:30:00.000Z");
  assert.equal(addDays("2026-12-31", 1), "2027-01-01");
});
