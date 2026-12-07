import { test } from "node:test";
import assert from "node:assert/strict";
import { formatDateTimeLocal, initialSessionWindow, zonedLocalDateTime } from "./session-time.ts";

test("local date-time inputs convert using the selected time zone", () => {
  assert.equal(zonedLocalDateTime("2026-12-07T13:45", "Africa/Lagos").toISOString(), "2026-12-07T12:45:00.000Z");
  assert.equal(zonedLocalDateTime("2026-07-01T13:45", "America/New_York").toISOString(), "2026-07-01T17:45:00.000Z");
});

test("formatting and defaults preserve the selected time zone", () => {
  const date = new Date("2026-12-07T12:45:00.000Z");
  assert.equal(formatDateTimeLocal(date, "Africa/Lagos"), "2026-12-07T13:45");
  assert.deepEqual(initialSessionWindow("Africa/Lagos", date), {
    startsAt: "2026-12-07T14:00",
    endsAt: "2026-12-07T15:00",
  });
});

test("date-time input rejects nonexistent local dates and daylight-saving gaps", () => {
  assert.throws(() => zonedLocalDateTime("2026-02-30T10:00", "Africa/Lagos"), /valid date/);
  assert.throws(() => zonedLocalDateTime("2026-03-08T02:30", "America/New_York"), /clocks change/);
});
