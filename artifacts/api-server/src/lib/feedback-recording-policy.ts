import { canReadFeedback } from "./feedback-policy.ts";

export const MAX_FEEDBACK_RECORDING_BYTES = 25 * 1024 * 1024;
export const MAX_FEEDBACK_RECORDING_SECONDS = 15 * 60;

export const FEEDBACK_RECORDING_TYPES = [
  "audio/mpeg",
  "audio/mp4",
  "audio/aac",
  "audio/wav",
  "audio/x-wav",
  "audio/ogg",
  "audio/webm",
  "audio/flac",
] as const;

export type FeedbackShareAccess = {
  owner_id: string;
  reviewer_id: string | null;
  revoked: boolean;
};

export function canUploadFeedbackRecording(share: FeedbackShareAccess, userId: string) {
  return share.owner_id === userId && !share.revoked;
}

export function canPlayFeedbackRecording(share: FeedbackShareAccess, userId: string) {
  return canReadFeedback(share, userId);
}

export type AudioRange =
  | { kind: "none" }
  | { kind: "range"; start: number; end: number }
  | { kind: "invalid" };

export function parseAudioRange(header: string | undefined, size: number): AudioRange {
  if (!header) return { kind: "none" };
  if (!Number.isSafeInteger(size) || size <= 0) return { kind: "invalid" };

  const match = /^bytes=(\d*)-(\d*)$/.exec(header.trim());
  if (!match || (!match[1] && !match[2])) return { kind: "invalid" };

  if (!match[1]) {
    const suffixLength = Number(match[2]);
    if (!Number.isSafeInteger(suffixLength) || suffixLength <= 0) return { kind: "invalid" };
    return { kind: "range", start: Math.max(0, size - suffixLength), end: size - 1 };
  }

  const start = Number(match[1]);
  const requestedEnd = match[2] ? Number(match[2]) : size - 1;
  if (!Number.isSafeInteger(start) || !Number.isSafeInteger(requestedEnd) || start < 0 || start >= size || requestedEnd < start) {
    return { kind: "invalid" };
  }

  return { kind: "range", start, end: Math.min(requestedEnd, size - 1) };
}

export function validateFeedbackRecordingMetadata({
  contentType,
  sizeBytes,
  durationSeconds,
}: {
  contentType: string;
  sizeBytes: number;
  durationSeconds: number | undefined;
}) {
  const normalizedType = validateFeedbackRecordingIntent(contentType, sizeBytes);
  if (!Number.isFinite(durationSeconds) || durationSeconds! <= 0 || durationSeconds! > MAX_FEEDBACK_RECORDING_SECONDS) {
    throw new Error("Audio recordings must be 15 minutes or shorter.");
  }
  return normalizedType;
}

export function validateFeedbackRecordingIntent(contentType: string, sizeBytes: number) {
  const normalizedType = contentType.split(";", 1)[0]!.trim().toLowerCase();
  if (!FEEDBACK_RECORDING_TYPES.includes(normalizedType as (typeof FEEDBACK_RECORDING_TYPES)[number])) {
    throw new Error("Choose an MP3, M4A, AAC, WAV, OGG, WebM or FLAC audio file.");
  }
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes < 1 || sizeBytes > MAX_FEEDBACK_RECORDING_BYTES) {
    throw new Error("Audio files must be 25 MB or smaller.");
  }
  return normalizedType;
}

export function sanitizeRecordingFileName(value: string) {
  const sanitized = value
    .replace(/[\\/]/g, "_")
    .replace(/[\u0000-\u001f\u007f"<>:|?*]/g, "_")
    .trim();
  return Array.from(sanitized).slice(0, 120).join("") || "recitation-audio";
}

export function recordingContentDisposition(value: string) {
  const fileName = sanitizeRecordingFileName(value);
  const asciiFallback = fileName.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_") || "recitation-audio";
  const utf8Name = encodeURIComponent(fileName).replace(/['()*]/g, (character) =>
    `%${character.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `inline; filename="${asciiFallback}"; filename*=UTF-8''${utf8Name}`;
}
