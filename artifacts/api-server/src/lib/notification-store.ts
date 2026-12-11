import { randomUUID } from "node:crypto";

type NotificationClient = {
  query: (text: string, values?: unknown[]) => Promise<unknown>;
};

type NotificationInput = {
  recipientId: string;
  actorId: string;
  kind:
    | "weekly_review_published"
    | "teacher_feedback_added"
    | "learner_note_added"
    | "learner_recording_uploaded"
    | "review_session_proposed";
  targetType: "weekly_review" | "feedback_share" | "review_session";
  targetId: string;
  eventKey: string;
};

export async function createUserNotification(client: NotificationClient, notification: NotificationInput) {
  await client.query(
    `INSERT INTO hc_notifications(id,recipient_id,actor_id,kind,target_type,target_id,event_key)
     VALUES($1,$2,$3,$4,$5,$6,$7)
     ON CONFLICT(event_key) DO NOTHING`,
    [
      randomUUID(),
      notification.recipientId,
      notification.actorId,
      notification.kind,
      notification.targetType,
      notification.targetId,
      notification.eventKey,
    ],
  );
}
