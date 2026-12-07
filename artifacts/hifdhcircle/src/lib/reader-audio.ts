export const DEFAULT_RECITER_ID = 7;
export const RECITER_PREFERENCE_KEY = 'hifdhcircle.reader.reciter.v1';
export const REPEAT_PREFERENCE_KEY = 'hifdhcircle.reader.repeat.v1';

export const REPEAT_MODES = ['once', 'twice', 'thrice', 'infinite'] as const;
export type RepeatMode = typeof REPEAT_MODES[number];

export function parseReciterPreference(value: string | null): number {
  const parsed = value === null ? Number.NaN : Number(value);
  return Number.isInteger(parsed) && parsed > 0 && parsed <= 10_000 ? parsed : DEFAULT_RECITER_ID;
}

export function parseRepeatPreference(value: string | null): RepeatMode {
  return REPEAT_MODES.includes(value as RepeatMode) ? value as RepeatMode : 'once';
}

/** completedPlays includes the play that just ended; these options count total plays. */
export function shouldRepeatAyah(mode: RepeatMode, completedPlays: number): boolean {
  if (mode === 'infinite') return true;
  const totalPlays = mode === 'once' ? 1 : mode === 'twice' ? 2 : 3;
  return completedPlays < totalPlays;
}
