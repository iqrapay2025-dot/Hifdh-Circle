import { useQueryClient } from '@tanstack/react-query';
import { getGetLearningQueryKey, useGetChapters, useGetLearning } from '@workspace/api-client-react';
import { useMemo } from 'react';

export const DAY_SHORT = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
export const DEFAULT_INTERVALS = [0, 1, 3, 7, 14, 30];

export function useInvalidateLearning() {
  const qc = useQueryClient();
  return () => qc.invalidateQueries({ queryKey: getGetLearningQueryKey() });
}

export function useChapterMap() {
  const { data } = useGetChapters();
  return useMemo(() => {
    const m = new Map<number, { name: string; arabicName: string; versesCount: number }>();
    (data ?? []).forEach((c) => m.set(c.id, c));
    return m;
  }, [data]);
}

export function surahLabel(map: Map<number, { name: string }>, n: number) {
  return map.get(n)?.name ?? `Surah ${n}`;
}

export function rangeLabel(start: number, end: number) {
  return start === end ? `Ayah ${start}` : `Ayahs ${start}–${end}`;
}

/* ---------- timezone-aware calendar helpers (profile.timezone) ---------- */
export function safeTz(tz?: string | null): string {
  if (!tz) return Intl.DateTimeFormat().resolvedOptions().timeZone;
  try { new Intl.DateTimeFormat('en-GB', { timeZone: tz }); return tz; } catch { return 'UTC'; }
}

/** Calendar key (YYYY-MM-DD) of an instant in the given timezone. Plain YYYY-MM-DD strings are returned untouched. */
export function dayKeyIn(value: string | Date, tz: string): string {
  if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const d = typeof value === 'string' ? new Date(value) : value;
  const parts = new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(d);
  const get = (t: string) => parts.find((p) => p.type === t)?.value ?? '';
  return `${get('year')}-${get('month')}-${get('day')}`;
}

export function todayIn(tz: string): string { return dayKeyIn(new Date(), tz); }

/** Shift a YYYY-MM-DD key by n calendar days (pure calendar arithmetic, no device zone). */
export function addDaysKey(key: string, n: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const t = new Date(Date.UTC(y, m - 1, d + n));
  return t.toISOString().slice(0, 10);
}

export function weekdayOfKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay();
}

/** Format a calendar key (or instant, resolved in tz) as a date label without UTC drift. */
export function fmtDay(value: string | Date, tz: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short' }): string {
  const key = dayKeyIn(value, tz);
  const [y, m, d] = key.split('-').map(Number);
  return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(Date.UTC(y, m - 1, d)));
}

/** Format an instant with time in tz. */
export function fmtInstant(value: string, tz: string, opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }): string {
  return new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: tz }).format(new Date(value));
}

export function hourIn(tz: string): number {
  return Number(new Intl.DateTimeFormat('en-GB', { timeZone: tz, hour: '2-digit', hour12: false }).format(new Date())) % 24;
}

export function useTimezone(): string {
  const { data } = useGetLearning();
  return safeTz(data?.profile.timezone);
}

/** @deprecated device-local; prefer todayIn(tz) */
export function todayISO(tz?: string) {
  return todayIn(safeTz(tz));
}

export function dayKey(iso: string) {
  return iso.slice(0, 10);
}

export function errorMessage(e: unknown): string {
  if (e && typeof e === 'object') {
    const anyE = e as { data?: { error?: string; message?: string }; message?: string };
    return anyE.data?.error ?? anyE.data?.message ?? anyE.message ?? 'Something went wrong.';
  }
  return 'Something went wrong.';
}

export function isDue(dueAt: string, tz: string) {
  return dayKeyIn(dueAt, tz) <= todayIn(tz);
}

export function isOverdue(dueAt: string, tz: string) {
  return dayKeyIn(dueAt, tz) < todayIn(tz);
}

/** Honest expected finish: walk study weekdays from start, one session per study day. */
export function expectedFinish(startKey: string, sessions: number, studyDays: number[]): string | null {
  if (!sessions || !studyDays.length || !/^\d{4}-\d{2}-\d{2}$/.test(startKey)) return null;
  let key = startKey; let done = 0;
  for (let i = 0; i < 4000; i++) {
    if (studyDays.includes(weekdayOfKey(key))) { done++; if (done >= sessions) return key; }
    key = addDaysKey(key, 1);
  }
  return null;
}

export function feedbackHref(revisionId?: string) {
  return revisionId ? `/feedback?revision=${encodeURIComponent(revisionId)}` : '/feedback';
}

export function readerHref(surah: number, from: number, to: number) {
  return `/quran?surah=${surah}&from=${from}&to=${to}`;
}

export const OUTCOME_META: Record<string, { label: string; tone: string; dot: string; hint: string }> = {
  strong: { label: 'Strong', tone: 'bg-[hsl(var(--sage)/0.12)] text-[hsl(var(--sage))]', dot: 'bg-[hsl(var(--sage))]', hint: 'Recited fluently. The interval moves forward.' },
  needs_practice: { label: 'Needs practice', tone: 'bg-[hsl(var(--dawn)/0.16)] text-[hsl(var(--forest-2))]', dot: 'bg-[hsl(var(--dawn))]', hint: 'A few hesitations. Back tomorrow.' },
  weak: { label: 'Weak', tone: 'bg-[hsl(var(--rose)/0.12)] text-[hsl(var(--rose))]', dot: 'bg-[hsl(var(--rose))]', hint: 'Slipped away. Back tomorrow, at the front of the queue.' },
};
