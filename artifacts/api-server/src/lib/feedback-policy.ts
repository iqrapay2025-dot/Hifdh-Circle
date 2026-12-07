export type FeedbackAccess = { owner_id: string; reviewer_id: string | null; revoked: boolean };

export function canReadFeedback(share: FeedbackAccess, userId: string) {
  return share.owner_id === userId || (!share.revoked && share.reviewer_id === userId);
}

export function canWriteFeedback(share: FeedbackAccess, userId: string) {
  return !share.revoked && share.reviewer_id === userId && share.owner_id !== userId;
}

export function canWriteLearnerPassageNote(share: FeedbackAccess, userId: string) {
  return !share.revoked && share.owner_id === userId && !!share.reviewer_id;
}
