type WallClock = { year: number; month: number; day: number; hour: number; minute: number; second: number };

function wallClockAt(date: Date, timeZone: string): WallClock {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hourCycle: "h23",
  }).formatToParts(date);
  const value = (type: string) => Number(parts.find((part) => part.type === type)?.value);
  return { year: value("year"), month: value("month"), day: value("day"), hour: value("hour"), minute: value("minute"), second: value("second") };
}

function localValue(parts: WallClock) {
  return `${String(parts.year).padStart(4, "0")}-${String(parts.month).padStart(2, "0")}-${String(parts.day).padStart(2, "0")}T${String(parts.hour).padStart(2, "0")}:${String(parts.minute).padStart(2, "0")}`;
}

export function formatDateTimeLocal(date: Date, timeZone: string) {
  return localValue(wallClockAt(date, timeZone));
}

export function zonedLocalDateTime(value: string, timeZone: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(value);
  if (!match) throw new Error("Choose a valid date and time.");
  const [, yearText, monthText, dayText, hourText, minuteText] = match;
  const requested: WallClock = {
    year: Number(yearText), month: Number(monthText), day: Number(dayText),
    hour: Number(hourText), minute: Number(minuteText), second: 0,
  };
  const targetWallTime = Date.UTC(requested.year, requested.month - 1, requested.day, requested.hour, requested.minute);
  const calendar = new Date(targetWallTime);
  if (
    calendar.getUTCFullYear() !== requested.year || calendar.getUTCMonth() + 1 !== requested.month ||
    calendar.getUTCDate() !== requested.day || requested.hour > 23 || requested.minute > 59
  ) throw new Error("Choose a valid date and time.");

  let instant = targetWallTime;
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const observed = wallClockAt(new Date(instant), timeZone);
    const observedWallTime = Date.UTC(observed.year, observed.month - 1, observed.day, observed.hour, observed.minute, observed.second);
    const difference = targetWallTime - observedWallTime;
    if (difference === 0) return new Date(instant);
    instant += difference;
  }
  throw new Error("That local time does not exist because the clocks change. Choose another time.");
}

export function initialSessionWindow(timeZone: string, now = new Date()) {
  const current = wallClockAt(now, timeZone);
  let wallHour = Date.UTC(current.year, current.month - 1, current.day, current.hour + 1);
  for (let attempt = 0; attempt < 6; attempt += 1) {
    const startWall = new Date(wallHour);
    const endWall = new Date(wallHour + 60 * 60_000);
    const startsAt = localValue({
      year: startWall.getUTCFullYear(), month: startWall.getUTCMonth() + 1, day: startWall.getUTCDate(),
      hour: startWall.getUTCHours(), minute: 0, second: 0,
    });
    const endsAt = localValue({
      year: endWall.getUTCFullYear(), month: endWall.getUTCMonth() + 1, day: endWall.getUTCDate(),
      hour: endWall.getUTCHours(), minute: 0, second: 0,
    });
    try {
      const start = zonedLocalDateTime(startsAt, timeZone);
      const end = zonedLocalDateTime(endsAt, timeZone);
      if (start.getTime() > now.getTime() && end.getTime() - start.getTime() >= 15 * 60_000 && end.getTime() - start.getTime() <= 3 * 60 * 60_000) {
        return { startsAt: localValue({ ...wallClockAt(start, timeZone), minute: 0 }), endsAt: localValue({ ...wallClockAt(end, timeZone), minute: 0 }) };
      }
    } catch {
      // Skip a wall-clock hour that does not exist during a daylight-saving transition.
    }
    wallHour += 60 * 60_000;
  }
  throw new Error("Could not choose a default session time in this time zone.");
}
