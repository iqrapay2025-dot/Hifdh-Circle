export const MAX_REVIEW_INTERVAL_DAYS = 365;

export type ReviewIntervalTextResult =
  | { valid: true; intervals: number[]; normalizedText: string }
  | { valid: false; error: string };

export function normalizeReviewIntervals(values: readonly unknown[]): number[] {
  if (values.length === 0) {
    throw new Error("Enter 0 and at least one later review day.");
  }

  const normalized = values.includes(0) ? [...values] : [0, ...values];
  if (normalized.length < 2) {
    throw new Error("Enter 0 and at least one later review day.");
  }
  if (normalized.some((day) => typeof day !== "number" || !Number.isSafeInteger(day) || day < 0 || day > MAX_REVIEW_INTERVAL_DAYS)) {
    throw new Error(`Use whole-number review intervals from 0 to ${MAX_REVIEW_INTERVAL_DAYS} days.`);
  }
  const normalizedNumbers = normalized as number[];
  if (normalizedNumbers[0] !== 0) {
    throw new Error("Move 0 to the beginning of the review intervals.");
  }
  if (normalizedNumbers.some((day, index) => index > 0 && day <= normalizedNumbers[index - 1]!)) {
    throw new Error("Keep review intervals strictly increasing with no duplicates.");
  }

  return normalizedNumbers;
}

export function parseReviewIntervalText(input: string): ReviewIntervalTextResult {
  const trimmed = input.trim();
  if (!trimmed) {
    return { valid: false, error: "Enter review intervals in days." };
  }

  const parts = trimmed.split(",");
  if (parts.some((part) => !part.trim())) {
    return { valid: false, error: "Remove empty entries and separate review days with commas." };
  }

  const values: number[] = [];
  for (const part of parts) {
    const value = part.trim();
    if (value.startsWith("-")) {
      return { valid: false, error: "Negative review intervals are not allowed." };
    }
    if (!/^\d+$/.test(value)) {
      return { valid: false, error: "Use comma-separated whole numbers; decimals and text are not allowed." };
    }
    const day = Number(value);
    if (!Number.isSafeInteger(day) || day > MAX_REVIEW_INTERVAL_DAYS) {
      return { valid: false, error: `Use whole-number review intervals from 0 to ${MAX_REVIEW_INTERVAL_DAYS} days.` };
    }
    values.push(day);
  }

  try {
    const intervals = normalizeReviewIntervals(values);
    return { valid: true, intervals, normalizedText: intervals.join(", ") };
  } catch (error) {
    return {
      valid: false,
      error: error instanceof Error ? error.message : "Check the order of your review intervals.",
    };
  }
}

export function addReviewIntervalShortcut(intervals: readonly number[], day: number): number[] {
  const normalized = normalizeReviewIntervals(intervals);
  if (!Number.isSafeInteger(day) || day < 1 || day > MAX_REVIEW_INTERVAL_DAYS) {
    throw new Error(`Shortcut days must be between 1 and ${MAX_REVIEW_INTERVAL_DAYS}.`);
  }
  if (normalized.includes(day)) return normalized;
  return [...normalized, day].sort((a, b) => a - b);
}
