import { useQueryClient } from '@tanstack/react-query';
import { getGetLearningQueryKey, useGetChapters } from '@workspace/api-client-react';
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

export function todayISO() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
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

export function isDue(dueAt: string) {
  return new Date(dueAt).getTime() <= endOfToday();
}

export function endOfToday() {
  const d = new Date();
  d.setHours(23, 59, 59, 999);
  return d.getTime();
}

export function readerHref(surah: number, from: number, to: number) {
  return `/quran?surah=${surah}&from=${from}&to=${to}`;
}

export const OUTCOME_META: Record<string, { label: string; tone: string; dot: string; hint: string }> = {
  strong: { label: 'Strong', tone: 'bg-[hsl(var(--sage)/0.12)] text-[hsl(var(--sage))]', dot: 'bg-[hsl(var(--sage))]', hint: 'Recited fluently. The interval moves forward.' },
  needs_practice: { label: 'Needs practice', tone: 'bg-[hsl(var(--dawn)/0.16)] text-[hsl(26_70%_32%)]', dot: 'bg-[hsl(var(--dawn))]', hint: 'A few hesitations. Back tomorrow.' },
  weak: { label: 'Weak', tone: 'bg-[hsl(var(--rose)/0.12)] text-[hsl(var(--rose))]', dot: 'bg-[hsl(var(--rose))]', hint: 'Slipped away. Back tomorrow, at the front of the queue.' },
};
