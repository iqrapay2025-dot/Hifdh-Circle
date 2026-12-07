import {
  pgTable,
  text,
  integer,
  timestamp,
  pgPolicy,
  check,
  primaryKey,
  index,
} from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { circlesTable, feedbackSharesTable, learnersTable } from "./learning";

export const feedbackRecordingUploadsTable = pgTable("hc_feedback_recording_uploads", {
  id: text("id").primaryKey(),
  shareId: text("share_id").notNull().references(() => feedbackSharesTable.id, { onDelete: "cascade" }),
  ownerId: text("owner_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  objectPath: text("object_path").notNull().unique(),
  fileName: text("file_name").notNull(),
  contentType: text("content_type").notNull(),
  sizeBytes: integer("size_bytes").notNull(),
  uploadExpiresAt: timestamp("upload_expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [
  check("feedback_recording_upload_size", sql`${table.sizeBytes} > 0 AND ${table.sizeBytes} <= 26214400`),
  index("feedback_recording_upload_owner_idx").on(table.ownerId, table.shareId),
  pgPolicy("feedback_recording_upload_owner", {
    for: "all",
    using: sql`${table.ownerId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.ownerId} = current_setting('app.user_id', true)`,
  }),
]).enableRLS();

export const reviewSessionsTable = pgTable("hc_review_sessions", {
  id: text("id").primaryKey(),
  creatorId: text("creator_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  kind: text("kind").notNull(),
  feedbackShareId: text("feedback_share_id").references(() => feedbackSharesTable.id, { onDelete: "cascade" }),
  circleId: text("circle_id").references(() => circlesTable.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  startsAt: timestamp("starts_at", { withTimezone: true }).notNull(),
  endsAt: timestamp("ends_at", { withTimezone: true }).notNull(),
  timeZone: text("time_zone").notNull(),
  status: text("status").notNull().default("pending"),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [
  check("review_session_kind", sql`${table.kind} IN ('individual', 'circle')`),
  check("review_session_status", sql`${table.status} IN ('pending', 'confirmed', 'declined', 'cancelled')`),
  check("review_session_scope", sql`(${table.kind} = 'individual' AND ${table.feedbackShareId} IS NOT NULL AND ${table.circleId} IS NULL) OR (${table.kind} = 'circle' AND ${table.circleId} IS NOT NULL AND ${table.feedbackShareId} IS NULL)`),
  check("review_session_time_range", sql`${table.endsAt} > ${table.startsAt}`),
  index("review_sessions_starts_at_idx").on(table.startsAt),
  pgPolicy("review_session_creator", {
    for: "all",
    using: sql`${table.creatorId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.creatorId} = current_setting('app.user_id', true)`,
  }),
]).enableRLS();

export const reviewSessionParticipantsTable = pgTable("hc_review_session_participants", {
  sessionId: text("session_id").notNull().references(() => reviewSessionsTable.id, { onDelete: "cascade" }),
  userId: text("user_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  response: text("response").notNull().default("pending"),
  respondedAt: timestamp("responded_at", { withTimezone: true }),
}, table => [
  primaryKey({ columns: [table.sessionId, table.userId] }),
  check("review_session_participant_response", sql`${table.response} IN ('pending', 'confirmed', 'declined')`),
  index("review_session_participants_user_idx").on(table.userId, table.sessionId),
  pgPolicy("review_session_participant_self", {
    for: "all",
    using: sql`${table.userId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.userId} = current_setting('app.user_id', true)`,
  }),
]).enableRLS();
