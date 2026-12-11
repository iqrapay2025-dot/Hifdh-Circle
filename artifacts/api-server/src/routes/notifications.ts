import { Router, type IRouter } from "express";
import {
  GetNotificationsResponse,
  MarkNotificationReadParams,
  MarkNotificationReadResponse,
} from "@workspace/api-zod";
import { handle, protect, uid } from "../lib/http";
import { transact } from "../lib/learning-store";
import {
  markNotificationReadSql,
  notificationView,
  visibleNotificationFilter,
} from "../lib/notifications";

const router: IRouter = Router();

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
    const { rows } = await client.query(markNotificationReadSql, [id, userId]);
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
