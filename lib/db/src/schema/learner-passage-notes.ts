import { createInsertSchema } from "drizzle-zod";
import { index, pgPolicy, pgTable, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { z } from "zod/v4";
import { feedbackSharesTable, learnersTable } from "./learning";

export const learnerPassageNotesTable = pgTable("hc_feedback_notes", {
  id: text("id").primaryKey(),
  shareId: text("share_id").notNull().references(() => feedbackSharesTable.id, { onDelete: "cascade" }),
  ownerId: text("owner_id").notNull().references(() => learnersTable.userId, { onDelete: "cascade" }),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, table => [
  index("feedback_notes_share_created_idx").on(table.shareId, table.createdAt),
  pgPolicy("feedback_notes_owner_write", {
    for: "all",
    using: sql`${table.ownerId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.ownerId} = current_setting('app.user_id', true)`,
  }),
  pgPolicy("feedback_notes_active_reviewer_read", {
    for: "select",
    using: sql`EXISTS (
      SELECT 1 FROM hc_feedback_shares s
      WHERE s.id = ${table.shareId}
        AND s.owner_id = ${table.ownerId}
        AND s.reviewer_id = current_setting('app.user_id', true)
        AND NOT s.revoked
    )`,
  }),
]).enableRLS();

export const insertLearnerPassageNoteSchema = createInsertSchema(learnerPassageNotesTable).omit({
  id: true,
  createdAt: true,
});

export type InsertLearnerPassageNote = z.infer<typeof insertLearnerPassageNoteSchema>;
export type LearnerPassageNoteRow = typeof learnerPassageNotesTable.$inferSelect;
