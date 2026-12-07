export type WeeklyReviewShare = {
  id: string;
  owner_id: string;
  reviewer_id: string | null;
  revoked: boolean;
};

export type WeeklyReviewAccess = {
  actorId: string;
  ownerId: string;
  reviewerId: string;
  status: "draft" | "published";
  selectedShares: WeeklyReviewShare[];
};

export function validateWeeklyRange(weekStart: string, weekEnd: string) {
  const parseDay = (value: string) => {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
    const date = new Date(`${value}T00:00:00.000Z`);
    return Number.isFinite(date.getTime()) && date.toISOString().slice(0, 10) === value ? date : null;
  };
  const start = parseDay(weekStart);
  const end = parseDay(weekEnd);
  if (!start || !end) throw new Error("Choose valid start and end dates for the review week.");
  if ((end.getTime() - start.getTime()) / 86400000 !== 6) {
    throw new Error("A weekly review must cover exactly seven calendar days.");
  }
}

export function validateSharedPassageSelection(
  selectedIds: string[],
  ownerId: string,
  reviewerId: string,
  shares: WeeklyReviewShare[],
) {
  const uniqueIds = [...new Set(selectedIds)];
  if (uniqueIds.length === 0 || uniqueIds.length !== selectedIds.length || uniqueIds.length > 30) {
    throw new Error("Choose between one and thirty different shared passages.");
  }
  const byId = new Map(shares.map((share) => [share.id, share]));
  const selected = uniqueIds.map((id) => byId.get(id));
  if (selected.some((share) => !share || share.owner_id !== ownerId || share.reviewer_id !== reviewerId || share.revoked)) {
    throw new Error("Every passage must be actively shared with this learner and assessor.");
  }
  return selected as WeeklyReviewShare[];
}

export function canReadWeeklyReview(access: WeeklyReviewAccess) {
  if (access.actorId === access.ownerId) return access.status === "published";
  if (access.actorId !== access.reviewerId || access.selectedShares.length === 0) return false;
  return access.selectedShares.every((share) =>
    share.owner_id === access.ownerId && share.reviewer_id === access.reviewerId && !share.revoked
  );
}
