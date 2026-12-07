import { createInsertSchema } from "drizzle-zod";
import { check, index, pgPolicy, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { learnersTable } from "./learning";

export const userNotificationsTable = pgTable("hc_notifications", {
  id: text("id").primaryKey(),
  recipientId: text("recipient_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  actorId: text("actor_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  targetType: text("target_type").notNull(),
  targetId: text("target_id").notNull(),
  eventKey: text("event_key").notNull().unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  readAt: timestamp("read_at", { withTimezone: true }),
}, table => [
  check("notification_kind", sql`${table.kind} IN ('weekly_review_published', 'learner_note_added', 'learner_recording_uploaded')`),
  check("notification_target_type", sql`${table.targetType} IN ('weekly_review', 'feedback_share')`),
  index("notifications_recipient_created_idx").on(table.recipientId, table.createdAt),
  index("notifications_recipient_unread_idx").on(table.recipientId, table.readAt),
  pgPolicy("notification_recipient_access", {
    for: "all",
    using: sql`${table.recipientId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.recipientId} = current_setting('app.user_id', true) OR (
      ${table.actorId} = current_setting('app.user_id', true) AND (
      (${table.kind} = 'weekly_review_published' AND ${table.targetType} = 'weekly_review' AND EXISTS (
        SELECT 1 FROM hc_assessor_reports r
        WHERE r.id = ${table.targetId}
          AND r.owner_id = ${table.recipientId}
          AND r.reviewer_id = ${table.actorId}
          AND r.status = 'published'
      ))
      OR
      (${table.kind} IN ('learner_note_added', 'learner_recording_uploaded') AND ${table.targetType} = 'feedback_share' AND EXISTS (
        SELECT 1 FROM hc_feedback_shares s
        WHERE s.id = ${table.targetId}
          AND s.owner_id = ${table.actorId}
          AND s.reviewer_id = ${table.recipientId}
          AND NOT s.revoked
      ))
      )
    )`,
  }),
]).enableRLS();

export const insertUserNotificationSchema = createInsertSchema(userNotificationsTable).omit({
  id: true,
  createdAt: true,
  readAt: true,
});

export type InsertUserNotification = z.infer<typeof insertUserNotificationSchema>;
export type UserNotificationRow = typeof userNotificationsTable.$inferSelect;
