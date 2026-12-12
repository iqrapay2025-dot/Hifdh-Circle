import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import {
  CreateWeeklyReviewBody,
  CreateWeeklyReviewResponse,
  GetWeeklyReviewParams,
  GetWeeklyReviewResponse,
  GetWeeklyReviewsResponse,
  PublishWeeklyReviewParams,
  PublishWeeklyReviewResponse,
  UpdateWeeklyReviewBody,
  UpdateWeeklyReviewParams,
  UpdateWeeklyReviewResponse,
  type WeeklyReview,
} from "@workspace/api-zod";
import { createUserNotification } from "../lib/notification-store";
import { feedbackRelationshipKey } from "../lib/feedback-relationship";
import { canReadWeeklyReview, validateSharedPassageSelection, validateWeeklyRange, type WeeklyReviewShare } from "../lib/weekly-review-policy";
import { handle, protect, uid } from "../lib/http";
import { loadLearner, transact } from "../lib/learning-store";

const unavailable = () => Object.assign(new Error("This weekly review is unavailable or access has changed."), { status: 404 });

type WeeklyReviewRouterAuth = {
  protect: typeof protect;
  uid: typeof uid;
};

function requestWeekDate(rawValue: unknown, parsedValue: Date) {
  if (typeof rawValue !== "string" || !/^\d{4}-\d{2}-\d{2}$/.test(rawValue)) {
    throw new Error("Choose valid start and end dates for the review week.");
  }
  const checked = new Date(`${rawValue}T00:00:00.000Z`);
  if (!Number.isFinite(checked.getTime()) || checked.toISOString().slice(0, 10) !== rawValue || parsedValue.toISOString().slice(0, 10) !== rawValue) {
    throw new Error("Choose valid start and end dates for the review week.");
  }
  return rawValue;
}

type ReviewRow = {
  id: string;
  owner_id: string;
  reviewer_id: string;
  week_start: string;
  week_end: string;
  status: "draft" | "published";
  summary: string;
  created_at: Date;
  updated_at: Date;
  published_at: Date | null;
};

type PassageRow = {
  share_id: string;
  feedback: string;
  owner_id: string;
  reviewer_id: string | null;
  revoked: boolean;
  data: { surah: number; startAyah: number; endAyah: number };
};

async function reportPassages(client: any, reportId: string) {
  const { rows } = await client.query(
    `SELECT rp.share_id,rp.feedback,s.owner_id,s.reviewer_id,s.revoked,s.data
     FROM hc_assessor_report_passages rp
     JOIN hc_feedback_shares s ON s.id=rp.share_id
     WHERE rp.report_id=$1
     ORDER BY rp.share_id`,
    [reportId],
  );
  return rows as PassageRow[];
}

async function reviewView(client: any, row: ReviewRow, actorId: string): Promise<WeeklyReview> {
  const passages = await reportPassages(client, row.id);
  const accessShares: WeeklyReviewShare[] = passages.map((passage) => ({
    id: passage.share_id,
    owner_id: passage.owner_id,
    reviewer_id: passage.reviewer_id,
    revoked: passage.revoked,
  }));
  if (!canReadWeeklyReview({
    actorId,
    ownerId: row.owner_id,
    reviewerId: row.reviewer_id,
    status: row.status,
    selectedShares: accessShares,
  })) throw unavailable();

  const profiles = await client.query(
    "SELECT user_id,data FROM hc_learners WHERE user_id=ANY($1::text[])",
    [[row.owner_id, row.reviewer_id]],
  );
  const displayName = (userId: string) =>
    String(profiles.rows.find((profile: any) => profile.user_id === userId)?.data?.profile?.displayName || "Learner");

  return GetWeeklyReviewResponse.parse({
    id: row.id,
    learnerName: displayName(row.owner_id),
    reviewerName: displayName(row.reviewer_id),
    weekStart: row.week_start,
    weekEnd: row.week_end,
    status: row.status,
    summary: row.summary,
    createdAt: new Date(row.created_at).toISOString(),
    updatedAt: new Date(row.updated_at).toISOString(),
    publishedAt: row.published_at ? new Date(row.published_at).toISOString() : null,
    passages: passages.map((passage) => ({
      shareId: passage.share_id,
      surah: Number(passage.data.surah),
      startAyah: Number(passage.data.startAyah),
      endAyah: Number(passage.data.endAyah),
      feedback: passage.feedback,
    })),
  });
}

async function getReport(client: any, id: string): Promise<ReviewRow | undefined> {
  const { rows } = await client.query("SELECT * FROM hc_assessor_reports WHERE id=$1", [id]);
  return rows[0] as ReviewRow | undefined;
}

async function lockReport(client: any, id: string): Promise<ReviewRow | undefined> {
  const { rows } = await client.query("SELECT * FROM hc_assessor_reports WHERE id=$1 FOR UPDATE", [id]);
  return rows[0] as ReviewRow | undefined;
}

function validateReportText(summary: string, passages: { shareId: string; feedback: string }[]) {
  if (summary.trim().length < 3) throw new Error("Add at least three characters to the weekly summary.");
  if (passages.some((passage) => passage.feedback.trim().length < 3)) {
    throw new Error("Add at least three characters of feedback for every selected passage.");
  }
}

async function selectActiveShares(client: any, ownerId: string, reviewerId: string, shareIds: string[]) {
  const { rows } = await client.query(
    `SELECT id,owner_id,reviewer_id,revoked
     FROM hc_feedback_shares
     WHERE owner_id=$1 AND reviewer_id=$2 AND NOT revoked AND id=ANY($3::text[])
     FOR UPDATE`,
    [ownerId, reviewerId, shareIds],
  );
  return validateSharedPassageSelection(shareIds, ownerId, reviewerId, rows as WeeklyReviewShare[]);
}

async function replacePassages(client: any, reportId: string, ownerId: string, reviewerId: string, passages: { shareId: string; feedback: string }[]) {
  const shareIds = passages.map((passage) => passage.shareId);
  await selectActiveShares(client, ownerId, reviewerId, shareIds);
  await client.query("DELETE FROM hc_assessor_report_passages WHERE report_id=$1", [reportId]);
  for (const passage of passages) {
    await client.query(
      "INSERT INTO hc_assessor_report_passages(report_id,share_id,feedback) VALUES($1,$2,$3)",
      [reportId, passage.shareId, passage.feedback.trim()],
    );
  }
}

function conflictForDuplicateWeek(error: unknown): never {
  if (typeof error === "object" && error !== null && "code" in error && error.code === "23505") {
    throw Object.assign(new Error("A review already exists for this learner and week. Open it to continue."), { status: 409 });
  }
  throw error;
}

export function createWeeklyReviewsRouter(auth: WeeklyReviewRouterAuth = { protect, uid }): IRouter {
  const router: IRouter = Router();

  router.get("/weekly-reviews", auth.protect, handle(async (req, res) => {
    const userId = auth.uid(req);
    const reviews = await transact(userId, async (client) => {
      const { rows } = await client.query(
        `SELECT * FROM hc_assessor_reports
         WHERE (owner_id=$1 AND status='published') OR reviewer_id=$1
         ORDER BY created_at DESC
         LIMIT 100`,
        [userId],
      );
      const visible: WeeklyReview[] = [];
      for (const row of rows as ReviewRow[]) {
        try {
          visible.push(await reviewView(client, row, userId));
        } catch (error: any) {
          if (error.status !== 404) throw error;
        }
      }
      return visible;
    });
    res.json(GetWeeklyReviewsResponse.parse(reviews));
  }));

  router.post("/weekly-reviews", auth.protect, handle(async (req, res) => {
    const input = CreateWeeklyReviewBody.parse(req.body);
    const weekStart = requestWeekDate(req.body?.weekStart, input.weekStart);
    const weekEnd = requestWeekDate(req.body?.weekEnd, input.weekEnd);
    validateWeeklyRange(weekStart, weekEnd);
    validateReportText(input.summary, input.passages);
    const userId = auth.uid(req);

    try {
      const created = await transact(userId, async (client) => {
        const { rows: owners } = await client.query(
          "SELECT DISTINCT owner_id FROM hc_feedback_shares WHERE reviewer_id=$1 AND NOT revoked",
          [userId],
        );
        const ownerId = owners.find((row: any) => feedbackRelationshipKey(row.owner_id, userId) === input.relationshipKey)?.owner_id;
        if (!ownerId) throw Object.assign(new Error("This learner relationship is no longer active."), { status: 404 });
        const shares = await selectActiveShares(
          client,
          ownerId,
          userId,
          input.passages.map((passage) => passage.shareId),
        );
        if (!shares.length) throw unavailable();
        await loadLearner(client, ownerId);
        await loadLearner(client, userId);
        const id = randomUUID();
        const { rows } = await client.query(
          `INSERT INTO hc_assessor_reports(id,owner_id,reviewer_id,week_start,week_end,status,summary)
           VALUES($1,$2,$3,$4,$5,'draft',$6) RETURNING *`,
          [id, ownerId, userId, weekStart, weekEnd, input.summary.trim()],
        );
        for (const passage of input.passages) {
          await client.query(
            "INSERT INTO hc_assessor_report_passages(report_id,share_id,feedback) VALUES($1,$2,$3)",
            [id, passage.shareId, passage.feedback.trim()],
          );
        }
        return reviewView(client, rows[0] as ReviewRow, userId);
      });
      res.status(201).json(CreateWeeklyReviewResponse.parse(created));
    } catch (error) {
      conflictForDuplicateWeek(error);
    }
  }));

  router.get("/weekly-reviews/:id", auth.protect, handle(async (req, res) => {
    const { id } = GetWeeklyReviewParams.parse(req.params);
    const userId = auth.uid(req);
    const review = await transact(userId, async (client) => {
      const row = await getReport(client, id);
      if (!row) throw unavailable();
      return reviewView(client, row, userId);
    });
    res.json(GetWeeklyReviewResponse.parse(review));
  }));

  router.patch("/weekly-reviews/:id", auth.protect, handle(async (req, res) => {
    const { id } = UpdateWeeklyReviewParams.parse(req.params);
    const input = UpdateWeeklyReviewBody.parse(req.body);
    const weekStart = requestWeekDate(req.body?.weekStart, input.weekStart);
    const weekEnd = requestWeekDate(req.body?.weekEnd, input.weekEnd);
    validateWeeklyRange(weekStart, weekEnd);
    validateReportText(input.summary, input.passages);
    const userId = auth.uid(req);

    try {
      const updated = await transact(userId, async (client) => {
        const row = await lockReport(client, id);
        if (!row || row.reviewer_id !== userId || row.status !== "draft") throw unavailable();
        await replacePassages(client, id, row.owner_id, userId, input.passages);
        const { rows } = await client.query(
          `UPDATE hc_assessor_reports SET week_start=$2,week_end=$3,summary=$4,updated_at=now()
           WHERE id=$1 AND reviewer_id=$5 AND status='draft' RETURNING *`,
          [id, weekStart, weekEnd, input.summary.trim(), userId],
        );
        if (!rows[0]) throw unavailable();
        return reviewView(client, rows[0] as ReviewRow, userId);
      });
      res.json(UpdateWeeklyReviewResponse.parse(updated));
    } catch (error) {
      conflictForDuplicateWeek(error);
    }
  }));

  router.post("/weekly-reviews/:id/publish", auth.protect, handle(async (req, res) => {
    const { id } = PublishWeeklyReviewParams.parse(req.params);
    const userId = auth.uid(req);
    const published = await transact(userId, async (client) => {
      const row = await lockReport(client, id);
      if (!row || row.reviewer_id !== userId || row.status !== "draft") throw unavailable();
      const passages = await reportPassages(client, id);
      await selectActiveShares(
        client,
        row.owner_id,
        userId,
        passages.map((passage) => passage.share_id),
      );
      const { rows } = await client.query(
        `UPDATE hc_assessor_reports SET status='published',published_at=now(),updated_at=now()
         WHERE id=$1 AND reviewer_id=$2 AND status='draft' RETURNING *`,
        [id, userId],
      );
      if (!rows[0]) throw unavailable();
      await createUserNotification(client, {
        recipientId: row.owner_id,
        actorId: userId,
        kind: "weekly_review_published",
        targetType: "weekly_review",
        targetId: id,
        eventKey: `weekly-review-published:${id}`,
      });
      return reviewView(client, rows[0] as ReviewRow, userId);
    });
    res.json(PublishWeeklyReviewResponse.parse(published));
  }));

  return router;
}

export default createWeeklyReviewsRouter();
