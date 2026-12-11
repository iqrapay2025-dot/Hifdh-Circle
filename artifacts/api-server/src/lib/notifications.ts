export const visibleNotificationFilter = `(
  (n.kind='weekly_review_published' AND n.target_type='weekly_review' AND EXISTS (
    SELECT 1 FROM hc_assessor_reports r
    WHERE r.id=n.target_id AND r.owner_id=n.recipient_id AND r.status='published'
  ))
  OR
  (n.kind='teacher_feedback_added' AND n.target_type='feedback_share' AND EXISTS (
    SELECT 1 FROM hc_feedback_shares s
    WHERE s.id=n.target_id AND s.owner_id=n.recipient_id
  ))
  OR
  (n.kind IN ('learner_note_added','learner_recording_uploaded')
    AND n.target_type='feedback_share'
    AND EXISTS (
      SELECT 1 FROM hc_feedback_shares s
      WHERE s.id=n.target_id AND s.reviewer_id=n.recipient_id AND NOT s.revoked
    ))
  OR
  (n.kind='review_session_proposed'
    AND n.target_type='review_session'
    AND EXISTS (
      SELECT 1 FROM hc_review_sessions rs
      JOIN hc_review_session_participants rsp ON rsp.session_id=rs.id
      WHERE rs.id=n.target_id
        AND rsp.user_id=n.recipient_id
        AND rs.status NOT IN ('cancelled','declined')
        AND (
          (rs.kind='individual' AND EXISTS (
            SELECT 1 FROM hc_feedback_shares s
            WHERE s.id=rs.feedback_share_id
              AND NOT s.revoked
              AND (s.owner_id=n.recipient_id OR s.reviewer_id=n.recipient_id)
          ))
          OR
          (rs.kind='circle' AND EXISTS (
            SELECT 1 FROM hc_circles c
            WHERE c.id=rs.circle_id
              AND c.data->'members' @> jsonb_build_array(jsonb_build_object('userId', n.recipient_id))
          ))
        )
    ))
)`;

export const markNotificationReadSql = `UPDATE hc_notifications AS n
       SET read_at=COALESCE(n.read_at,now())
       WHERE n.id=$1 AND n.recipient_id=$2 AND ${visibleNotificationFilter}
       RETURNING *`;

export function defaultNotificationActorName(kind: string) {
  if (kind === "weekly_review_published" || kind === "teacher_feedback_added") return "Your assessor";
  if (kind === "review_session_proposed") return "Your review partner";
  return "Your learner";
}

export function notificationView(row: {
  id: string;
  kind: string;
  target_type: string;
  target_id: string;
  actor_name?: string | null;
  created_at: Date | string;
  read_at?: Date | string | null;
}) {
  const defaultName = defaultNotificationActorName(row.kind);
  return {
    id: row.id,
    kind: row.kind,
    targetType: row.target_type,
    targetId: row.target_id,
    actorName: String(row.actor_name || defaultName),
    createdAt: new Date(row.created_at).toISOString(),
    readAt: row.read_at ? new Date(row.read_at).toISOString() : null,
  };
}
