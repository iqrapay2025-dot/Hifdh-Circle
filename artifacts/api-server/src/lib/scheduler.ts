import { randomUUID } from "node:crypto";

export type PageBoundary = { page: number; startAyah: number; endAyah: number };

export function localDate(date: Date, timezone: string): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit" }).format(date);
}

export function addDays(day: string, count: number): string {
  const d = new Date(`${day}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + count);
  return d.toISOString().slice(0, 10);
}

export function atLocalNine(day: string, timezone: string): string {
  let date = new Date(`${day}T09:00:00Z`);
  for (let i = 0; i < 3; i++) {
    const parts = new Intl.DateTimeFormat("en-CA", { timeZone: timezone, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(date);
    const p = Object.fromEntries(parts.map(x => [x.type, x.value]));
    const rendered = Date.parse(`${p.year}-${p.month}-${p.day}T${p.hour}:${p.minute}:00Z`);
    date = new Date(date.getTime() + Date.parse(`${day}T09:00:00Z`) - rendered);
  }
  return date.toISOString();
}

export function generateTasks(startAyah: number, endAyah: number, target: number, startDate: string, studyDays: number[], targetDate?: string | null) {
  if (!studyDays.length || studyDays.some(x => !Number.isInteger(x) || x < 0 || x > 6)) throw new Error("Choose valid study days");
  if (!Number.isInteger(target) || target < 1 || endAyah < startAyah) throw new Error("Invalid passage or daily target");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(`${startDate}T12:00:00Z`)) || new Date(`${startDate}T12:00:00Z`).toISOString().slice(0, 10) !== startDate) throw new Error("Choose a valid start date");
  const tasks = [];
  let date = startDate;
  for (let ayah = startAyah; ayah <= endAyah;) {
    if (studyDays.includes(new Date(`${date}T12:00:00Z`).getUTCDay())) {
      const end = Math.min(endAyah, ayah + target - 1);
      tasks.push({ id: randomUUID(), date, startAyah: ayah, endAyah: end, completed: false });
      ayah = end + 1;
    }
    date = addDays(date, 1);
  }
  if (targetDate !== undefined && targetDate !== null) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate) || Number.isNaN(Date.parse(`${targetDate}T12:00:00Z`)) || new Date(`${targetDate}T12:00:00Z`).toISOString().slice(0, 10) !== targetDate) throw new Error("Choose a valid completion date");
    if (tasks.at(-1)!.date > targetDate) throw new Error(`This pace finishes on ${tasks.at(-1)!.date}, after your target. Increase the daily target, add study days or choose a later completion date.`);
  }
  return tasks;
}

export function generatePageTasks(
  pages: PageBoundary[],
  startPage: number,
  endPage: number,
  target: number,
  startDate: string,
  studyDays: number[],
  targetDate?: string | null,
) {
  const selected = pages.filter(page => page.page >= startPage && page.page <= endPage);
  if (
    !Number.isInteger(startPage) ||
    !Number.isInteger(endPage) ||
    startPage < 1 ||
    endPage < startPage ||
    selected.length !== endPage - startPage + 1 ||
    selected[0]?.page !== startPage ||
    selected.at(-1)?.page !== endPage
  ) {
    throw new Error("Choose a valid page range within this Surah");
  }
  if (!Number.isInteger(target) || target < 1 || target > 100) throw new Error("Choose a valid number of pages per session");
  if (!studyDays.length || studyDays.some(x => !Number.isInteger(x) || x < 0 || x > 6)) throw new Error("Choose valid study days");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(startDate) || Number.isNaN(Date.parse(`${startDate}T12:00:00Z`)) || new Date(`${startDate}T12:00:00Z`).toISOString().slice(0, 10) !== startDate) throw new Error("Choose a valid start date");

  const tasks = [];
  let date = startDate;
  for (let pageIndex = 0; pageIndex < selected.length;) {
    if (studyDays.includes(new Date(`${date}T12:00:00Z`).getUTCDay())) {
      const first = selected[pageIndex];
      const last = selected[Math.min(selected.length - 1, pageIndex + target - 1)];
      tasks.push({
        id: randomUUID(),
        date,
        startAyah: first.startAyah,
        endAyah: last.endAyah,
        startPage: first.page,
        endPage: last.page,
        completed: false,
      });
      pageIndex += target;
    }
    date = addDays(date, 1);
  }
  if (targetDate !== undefined && targetDate !== null) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(targetDate) || Number.isNaN(Date.parse(`${targetDate}T12:00:00Z`)) || new Date(`${targetDate}T12:00:00Z`).toISOString().slice(0, 10) !== targetDate) throw new Error("Choose a valid completion date");
    if (tasks.at(-1)!.date > targetDate) throw new Error(`This pace finishes on ${tasks.at(-1)!.date}, after your target. Increase pages per session, add study days or choose a later completion date.`);
  }
  return tasks;
}

export function nextReview(outcome: "strong" | "needs_practice" | "weak", cycle: number, intervals: number[], timezone: string, now = new Date()) {
  const nextCycle = outcome === "strong" ? Math.min(cycle + 1, intervals.length - 1) : cycle;
  const days = outcome === "strong" ? Math.max(1, intervals[nextCycle] ?? 30) : 1;
  return {
    cycle: nextCycle,
    dueAt: atLocalNine(addDays(localDate(now, timezone), days), timezone),
    priority: outcome === "weak" ? "high" : outcome === "needs_practice" ? "medium" : "normal",
    lastOutcome: outcome,
  };
}
