import { createInsertSchema } from "drizzle-zod";
import { pgPolicy, pgTable, primaryKey, text } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { assessorReportsTable } from "./assessor-reports";
import { feedbackSharesTable } from "./learning";

export const assessorReportPassagesTable = pgTable("hc_assessor_report_passages", {
  reportId: text("report_id").notNull().references(() => assessorReportsTable.id, { onDelete: "cascade" }),
  shareId: text("share_id").notNull().references(() => feedbackSharesTable.id, { onDelete: "cascade" }),
  feedback: text("feedback").notNull(),
}, table => {
  const participantRead = sql`EXISTS (
      SELECT 1
      FROM hc_assessor_reports r
      JOIN hc_feedback_shares s ON s.id = ${table.shareId}
      WHERE r.id = ${table.reportId}
        AND s.owner_id = r.owner_id
        AND s.reviewer_id = r.reviewer_id
        AND (
          (r.owner_id = current_setting('app.user_id', true) AND r.status = 'published')
          OR (r.reviewer_id = current_setting('app.user_id', true) AND NOT s.revoked)
        )
    )`;
  return [
    primaryKey({ columns: [table.reportId, table.shareId] }),
    pgPolicy("assessor_report_passage_participant_access", {
      for: "all",
      using: participantRead,
      withCheck: participantRead,
    }),
  ];
}).enableRLS();

export const insertAssessorReportPassageSchema = createInsertSchema(assessorReportPassagesTable);

export type InsertAssessorReportPassage = z.infer<typeof insertAssessorReportPassageSchema>;
export type AssessorReportPassageRow = typeof assessorReportPassagesTable.$inferSelect;
