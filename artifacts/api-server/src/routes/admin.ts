import { Router, type IRouter } from "express";
import {
  GetAdminAccessResponse,
  GetAdminReportsQueryParams,
  GetAdminReportsResponse,
  UpdateAdminReportReviewBody,
  UpdateAdminReportReviewParams,
  UpdateAdminReportReviewResponse,
} from "@workspace/api-zod";
import { pool } from "@workspace/db";
import { handle, protect, uid } from "../lib/http";
import { isAdminUser, requireAdmin } from "../lib/admin-auth";

const router: IRouter = Router();

type ReportRow = {
  id: string;
  reference: string;
  message: string;
  createdAt: Date | string;
  reviewedAt: Date | string | null;
};

function reportView(row: ReportRow) {
  return {
    id: row.id,
    reference: row.reference,
    message: row.message,
    createdAt: new Date(row.createdAt).toISOString(),
    reviewedAt: row.reviewedAt === null ? null : new Date(row.reviewedAt).toISOString(),
  };
}

router.get("/admin/access", protect, handle(async (req, res) => {
  res.json(GetAdminAccessResponse.parse({ isAdmin: isAdminUser(uid(req)) }));
}));

router.get("/admin/reports", protect, requireAdmin, handle(async (req, res) => {
  const { status, limit } = GetAdminReportsQueryParams.parse(req.query);
  const filter = status === "open"
    ? "WHERE reviewed_at IS NULL"
    : status === "reviewed"
      ? "WHERE reviewed_at IS NOT NULL"
      : "";

  // This owner connection bypasses RLS; the server-side allowlist must run before this query.
  const { rows } = await pool.query<ReportRow>(
    `SELECT id, reference, message, created_at AS "createdAt", reviewed_at AS "reviewedAt"
     FROM hc_reports ${filter}
     ORDER BY reviewed_at ASC NULLS FIRST, created_at DESC
     LIMIT $1`,
    [limit],
  );
  res.json(GetAdminReportsResponse.parse(rows.map(reportView)));
}));

router.patch("/admin/reports/:id/review", protect, requireAdmin, handle(async (req, res) => {
  const { id } = UpdateAdminReportReviewParams.parse(req.params);
  const { reviewed } = UpdateAdminReportReviewBody.parse(req.body);
  const reviewerId = reviewed ? uid(req) : null;

  // Only report review metadata changes; learner plans, notes, and history are not queried.
  const { rows } = await pool.query<ReportRow>(
    `UPDATE hc_reports
     SET reviewed_at = CASE WHEN $2 THEN now() ELSE NULL END,
         reviewed_by = CASE WHEN $2 THEN $3 ELSE NULL END
     WHERE id = $1
     RETURNING id, reference, message, created_at AS "createdAt", reviewed_at AS "reviewedAt"`,
    [id, reviewed, reviewerId],
  );
  if (!rows[0]) {
    res.status(404).json({ error: "Report not found" });
    return;
  }
  res.json(UpdateAdminReportReviewResponse.parse(reportView(rows[0])));
}));

export default router;
