import { pgTable, text, jsonb, timestamp, pgPolicy } from "drizzle-orm/pg-core";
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
}, table => [
  pgPolicy("report_self", {
    for: "all",
    using: sql`${table.userId} = current_setting('app.user_id', true)`,
    withCheck: sql`${table.userId} = current_setting('app.user_id', true)`,
  }),
]).enableRLS();
