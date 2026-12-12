function parseLocalDate(value: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  if (!match) return null;

  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) return null;
  return date;
}

export function localDateInputValue(date: Date): string {
  const year = String(date.getFullYear()).padStart(4, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function addLocalCalendarDays(value: string, days: number): string {
  const date = parseLocalDate(value);
  if (!date || !Number.isInteger(days)) return '';
  date.setDate(date.getDate() + days);
  return localDateInputValue(date);
}

export function weekEndDate(weekStart: string): string {
  return addLocalCalendarDays(weekStart, 6);
}

export function isSevenDayInclusiveRange(weekStart: string, weekEnd: string): boolean {
  return !!weekStart && !!weekEnd && weekEndDate(weekStart) === weekEnd;
}

export function formatWeekEndLabel(weekEnd: string): string {
  const date = parseLocalDate(weekEnd);
  if (!date) return 'Week ends —';
  const parts = new Intl.DateTimeFormat(undefined, {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).formatToParts(date);
  const part = (type: Intl.DateTimeFormatPartTypes) => parts.find((item) => item.type === type)?.value ?? '';
  return `Week ends ${part('weekday')} ${part('day')} ${part('month')}`;
}
