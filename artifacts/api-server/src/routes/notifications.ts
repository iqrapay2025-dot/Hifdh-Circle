import { Router, type IRouter } from "express";
import {
  GetNotificationsResponse,
  MarkNotificationReadParams,
  MarkNotificationReadResponse,
} from "@workspace/api-zod";
import { handle, protect, uid } from "../lib/http";
import { transact } from "../lib/learning-store";

const router: IRouter = Router();

const visibleNotificationFilter = `(
  (n.kind='weekly_review_published' AND EXISTS (
    SELECT 1 FROM hc_assessor_reports r
    WHERE r.id=n.target_id AND r.owner_id=n.recipient_id AND r.status='published'
  ))
  OR
  (n.kind IN ('learner_note_added','learner_recording_uploaded')
    AND n.target_type='feedback_share'
    AND EXISTS (
      SELECT 1 FROM hc_feedback_shares s
      WHERE s.id=n.target_id AND s.reviewer_id=n.recipient_id AND NOT s.revoked
    ))
)`;

function notificationView(row: any) {
  const defaultName = row.kind === "weekly_review_published" ? "Your assessor" : "Your learner";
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

router.get("/notifications", protect, handle(async (req, res) => {
  const userId = uid(req);
  const result = await transact(userId, async (client) => {
    const { rows } = await client.query(
      `SELECT n.*,actor.data->'profile'->>'displayName' AS actor_name
       FROM hc_notifications n
       LEFT JOIN hc_learners actor ON actor.user_id=n.actor_id
       WHERE n.recipient_id=$1 AND ${visibleNotificationFilter}
       ORDER BY n.created_at DESC
       LIMIT 100`,
      [userId],
    );
    const { rows: countRows } = await client.query(
      `SELECT COUNT(*)::integer AS count FROM hc_notifications n
       WHERE n.recipient_id=$1 AND n.read_at IS NULL AND ${visibleNotificationFilter}`,
      [userId],
    );
    return { items: rows.map(notificationView), unreadCount: Number(countRows[0]?.count ?? 0) };
  });
  res.json(GetNotificationsResponse.parse(result));
}));

router.post("/notifications/:id/read", protect, handle(async (req, res) => {
  const { id } = MarkNotificationReadParams.parse(req.params);
  const userId = uid(req);
  const notification = await transact(userId, async (client) => {
    const { rows } = await client.query(
      `UPDATE hc_notifications SET read_at=COALESCE(read_at,now())
       WHERE id=$1 AND recipient_id=$2 AND ${visibleNotificationFilter}
       RETURNING *`,
      [id, userId],
    );
    if (!rows[0]) throw Object.assign(new Error("This notification is unavailable."), { status: 404 });
    const { rows: actorRows } = await client.query(
      "SELECT data->'profile'->>'displayName' AS actor_name FROM hc_learners WHERE user_id=$1",
      [rows[0].actor_id],
    );
    return notificationView({ ...rows[0], actor_name: actorRows[0]?.actor_name });
  });
  res.json(MarkNotificationReadResponse.parse(notification));
}));

export default router;
