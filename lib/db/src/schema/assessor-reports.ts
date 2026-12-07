import { createInsertSchema } from "drizzle-zod";
import { check, date, index, pgPolicy, pgTable, text, timestamp, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { learnersTable } from "./learning";

export const assessorReportsTable = pgTable("hc_assessor_reports", {
  id: text("id").primaryKey(),
  ownerId: text("owner_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  reviewerId: text("reviewer_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  weekStart: date("week_start", { mode: "string" }).notNull(),
  weekEnd: date("week_end", { mode: "string" }).notNull(),
  status: text("status").notNull().default("draft"),
  summary: text("summary").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  publishedAt: timestamp("published_at", { withTimezone: true }),
}, table => [
  check("assessor_report_status", sql`${table.status} IN ('draft', 'published')`),
  check("assessor_report_week_range", sql`${table.weekEnd} >= ${table.weekStart}`),
  check("assessor_report_participants_distinct", sql`${table.ownerId} <> ${table.reviewerId}`),
  uniqueIndex("assessor_report_relationship_week_idx").on(table.ownerId, table.reviewerId, table.weekStart),
  index("assessor_report_reviewer_status_idx").on(table.reviewerId, table.status, table.createdAt),
  index("assessor_report_owner_status_idx").on(table.ownerId, table.status, table.createdAt),
  pgPolicy("assessor_report_owner_access", {
    for: "all",
    using: sql`${table.ownerId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.ownerId} = current_setting('app.user_id', true)`,
  }),
  pgPolicy("assessor_report_active_reviewer_access", {
    for: "all",
    using: sql`${table.reviewerId} = current_setting('app.user_id', true) AND EXISTS (
      SELECT 1 FROM hc_feedback_shares s
      WHERE s.owner_id = ${table.ownerId}
        AND s.reviewer_id = ${table.reviewerId}
        AND NOT s.revoked
    )`,
    withCheck: sql`${table.reviewerId} = current_setting('app.user_id', true) AND EXISTS (
      SELECT 1 FROM hc_feedback_shares s
      WHERE s.owner_id = ${table.ownerId}
        AND s.reviewer_id = ${table.reviewerId}
        AND NOT s.revoked
    )`,
  }),
]).enableRLS();

export const insertAssessorReportSchema = createInsertSchema(assessorReportsTable).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
  publishedAt: true,
});

export type InsertAssessorReport = z.infer<typeof insertAssessorReportSchema>;
export type AssessorReportRow = typeof assessorReportsTable.$inferSelect;
