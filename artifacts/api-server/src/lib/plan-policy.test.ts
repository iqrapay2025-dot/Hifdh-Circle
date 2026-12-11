import assert from "node:assert/strict";
import test from "node:test";
import { assertPlanPassageEditable, removePlanPreservingHistory } from "./plan-policy.ts";
import type { Plan } from "@workspace/api-zod";

const makePlan = (completedAyahs = 0, taskCompleted = false): Plan => ({
  id: "plan-1",
  name: "Al-Mulk",
  surah: 67,
  startAyah: 1,
  endAyah: 10,
  dailyTarget: 2,
  startDate: "2026-12-11",
  targetDate: null,
  studyDays: [0, 1, 2, 3, 4, 5, 6],
  status: "active",
  completedAyahs,
  tasks: [
    { id: "task-1", date: "2026-12-11", startAyah: 1, endAyah: 2, completed: taskCompleted },
  ],
});

test("a plan passage can change before any session is memorised", () => {
  assert.doesNotThrow(() => assertPlanPassageEditable(makePlan()));
});

test("a plan passage cannot change after memorised history exists", () => {
  assert.throws(() => assertPlanPassageEditable(makePlan(2, true)), {
    message: /learning history will be kept/,
    status: 409,
  });
});

test("deleting a plan preserves memorisation and revision history", () => {
  const plan = makePlan(2, true);
  const record = { surah: 67, startAyah: 1, endAyah: 2, date: "2026-12-11T09:00:00.000Z" };
  const revision = { id: "revision-1", surah: 67, startAyah: 1, endAyah: 2, dueAt: "2026-12-12T09:00:00.000Z", priority: "normal", cycle: 0, lastOutcome: "" };
  const data = { plans: [plan], records: [record], revisions: [revision] };

  const result = removePlanPreservingHistory(data, plan.id);
  assert.deepEqual(result.plans, []);
  assert.deepEqual(result.records, [record]);
  assert.deepEqual(result.revisions, [revision]);
  assert.deepEqual(data.plans, [plan]);
});

test("deleting an unknown plan reports not found", () => {
  const data = { plans: [] as Plan[] };
  assert.throws(() => removePlanPreservingHistory(data, "missing"), {
    message: "Plan not found",
    status: 404,
  });
});
