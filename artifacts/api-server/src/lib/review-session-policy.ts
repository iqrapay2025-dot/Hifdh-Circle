export type SessionResponse = "pending" | "confirmed" | "declined";
export type StoredSessionStatus = "pending" | "confirmed" | "declined" | "cancelled";

export function canProposeIndividualReview(
  share: { owner_id: string; reviewer_id: string | null; revoked: boolean },
  userId: string,
) {
  return !share.revoked && !!share.reviewer_id && (share.owner_id === userId || share.reviewer_id === userId);
}

export function currentCircleParticipantIds(
  members: { userId: string }[],
  userId: string,
): string[] | null {
  if (!members.some((member) => member.userId === userId)) return null;
  return [...new Set(members.map((member) => member.userId))];
}

export function canRespondToReviewSession({
  status,
  startsAt,
  isParticipant,
  isCurrentMember,
  now = new Date(),
}: {
  status: StoredSessionStatus;
  startsAt: Date | string;
  isParticipant: boolean;
  isCurrentMember: boolean;
  now?: Date;
}) {
  return status === "pending" && isParticipant && isCurrentMember && new Date(startsAt).getTime() > now.getTime();
}

export function deriveReviewSessionStatus(responses: SessionResponse[]): StoredSessionStatus {
  if (responses.length === 0) throw new Error("A review session needs at least one participant");
  if (responses.includes("declined")) return "declined";
  return responses.every((response) => response === "confirmed") ? "confirmed" : "pending";
}

export function effectiveReviewSessionStatus(
  status: StoredSessionStatus,
  endsAt: Date | string,
  now = new Date(),
): StoredSessionStatus | "past" {
  if (status === "cancelled" || status === "declined") return status;
  return new Date(endsAt).getTime() < now.getTime() ? "past" : status;
}

export function validateReviewSessionWindow(startsAt: Date | string, endsAt: Date | string, now = new Date()) {
  const start = new Date(startsAt);
  const end = new Date(endsAt);
  const duration = end.getTime() - start.getTime();
  if (!Number.isFinite(start.getTime()) || !Number.isFinite(end.getTime())) {
    throw new Error("Choose a valid session date and time.");
  }
  if (start.getTime() <= now.getTime()) throw new Error("Choose a future start time.");
  if (duration < 15 * 60_000 || duration > 3 * 60 * 60_000) {
    throw new Error("Sessions must be between 15 minutes and 3 hours.");
  }
}

export function validateReviewSessionTimeZone(timeZone: string) {
  try {
    new Intl.DateTimeFormat("en", { timeZone }).format();
  } catch {
    throw new Error("Choose a valid time zone.");
  }
}
