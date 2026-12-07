import { pgTable, text, jsonb, timestamp, pgPolicy, boolean, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const learnersTable = pgTable("hc_learners", {
  userId: text("user_id").primaryKey(),
  data: jsonb("data").notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [
  pgPolicy("learner_self", {
    for: "all",
    using: sql`${table.userId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.userId} = current_setting('app.user_id', true)`,
  }),
]).enableRLS();

export const circlesTable = pgTable("hc_circles", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull(),
  inviteHash: text("invite_hash").notNull().unique(),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [
  pgPolicy("circle_members", {
    for: "all",
    using: sql`${table.ownerId} = current_setting('app.user_id', true) OR ${table.data}->'members' @> jsonb_build_array(jsonb_build_object('userId',current_setting('app.user_id', true)))`,
    withCheck: sql`${table.ownerId} = current_setting('app.user_id', true) OR ${table.data}->'members' @> jsonb_build_array(jsonb_build_object('userId',current_setting('app.user_id', true)))`,
  }),
]).enableRLS();

export const reportsTable = pgTable("hc_reports", {
  id: text("id").primaryKey(),
  userId: text("user_id").notNull(),
  reference: text("reference").notNull(),
  message: text("message").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  reviewedAt: timestamp("reviewed_at", { withTimezone: true }),
  reviewedBy: text("reviewed_by"),
}, table => [
  pgPolicy("report_self", {
    for: "all",
    using: sql`${table.userId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.userId} = current_setting('app.user_id', true)`,
  }),
]).enableRLS();

export const feedbackSharesTable = pgTable("hc_feedback_shares", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => learnersTable.userId),
  reviewerId: text("reviewer_id").references(() => learnersTable.userId),
  inviteHash: text("invite_hash").notNull().unique(),
  inviteExpiresAt: timestamp("invite_expires_at", { withTimezone: true }).notNull(),
  revoked: boolean("revoked").default(false).notNull(),
  data: jsonb("data").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [
  check("feedback_valid_range", sql`(${table.data}->>'surah')::integer BETWEEN 1 AND 114 AND (${table.data}->>'startAyah')::integer >= 1 AND (${table.data}->>'endAyah')::integer BETWEEN (${table.data}->>'startAyah')::integer AND 286`),
  pgPolicy("feedback_participants", {
    for: "all",
    using: sql`${table.ownerId} = current_setting('app.user_id', true) OR (${table.reviewerId} = current_setting('app.user_id', true) AND NOT ${table.revoked})`,
    withCheck: sql`${table.ownerId} = current_setting('app.user_id', true) OR (${table.reviewerId} = current_setting('app.user_id', true) AND NOT ${table.revoked})`,
  }),
]).enableRLS();
