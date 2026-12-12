import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { test } from "node:test";
import express from "express";
import pinoHttp from "pino-http";
import { feedbackRelationshipKey } from "../lib/feedback-relationship.ts";

type ReviewResponse = {
  id: string;
  weekStart: string;
  weekEnd: string;
  status: "draft" | "published";
  publishedAt: string | null;
};

test("weekly review routes create, fetch, update, and publish DATE values without query casts", {
  skip: process.env.RUN_WEEKLY_REVIEW_DB_TESTS !== "1" || !process.env.DATABASE_URL,
}, async () => {
  const [{ pool }, { createWeeklyReviewsRouter }] = await Promise.all([
    import("@workspace/db"),
    import("./weekly-reviews.ts"),
  ]);

  const ownerId = `test-weekly-route-owner-${randomUUID()}`;
  const reviewerId = `test-weekly-route-reviewer-${randomUUID()}`;
  const shareId = randomUUID();
  const inviteHash = randomUUID();
  const app = express();
  app.use(pinoHttp({ autoLogging: false }));
  app.use(express.json());
  app.use(createWeeklyReviewsRouter({
    protect: (_req, _res, next) => next(),
    uid: () => reviewerId,
  }));

  const server = app.listen(0);
  await new Promise<void>((resolve, reject) => {
    server.once("listening", resolve);
    server.once("error", reject);
  });
  const address = server.address();
  assert.ok(address && typeof address !== "string");
  const baseUrl = `http://127.0.0.1:${address.port}`;
  let reviewId: string | undefined;

  try {
    await pool.query(
      "INSERT INTO hc_learners(user_id,data) VALUES($1,$2),($3,$4)",
      [
        ownerId,
        JSON.stringify({ profile: { displayName: "Route test learner" } }),
        reviewerId,
        JSON.stringify({ profile: { displayName: "Route test assessor" } }),
      ],
    );
    await pool.query(
      `INSERT INTO hc_feedback_shares(id,owner_id,reviewer_id,invite_hash,invite_expires_at,revoked,data)
       VALUES($1,$2,$3,$4,$5,false,$6)`,
      [
        shareId,
        ownerId,
        reviewerId,
        inviteHash,
        new Date("2099-01-01T00:00:00.000Z"),
        JSON.stringify({ surah: 1, startAyah: 1, endAyah: 7, comments: [], learnerNotes: [] }),
      ],
    );

    const createResponse = await fetch(`${baseUrl}/weekly-reviews`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        relationshipKey: feedbackRelationshipKey(ownerId, reviewerId),
        weekStart: "2026-12-12",
        weekEnd: "2026-12-18",
        summary: "A focused week of practice.",
        passages: [{ shareId, feedback: "Pause at the transition before continuing." }],
      }),
    });
    const created = await createResponse.json() as ReviewResponse;
    assert.equal(createResponse.status, 201, JSON.stringify(created));
    assert.equal(created.weekStart, "2026-12-12");
    assert.equal(created.weekEnd, "2026-12-18");
    reviewId = created.id;

    const uncastDates = await pool.query(
      "SELECT week_start,week_end FROM hc_assessor_reports WHERE id=$1",
      [reviewId],
    );
    assert.equal(typeof uncastDates.rows[0].week_start, "string");
    assert.equal(typeof uncastDates.rows[0].week_end, "string");

    const fetchResponse = await fetch(`${baseUrl}/weekly-reviews/${reviewId}`);
    const fetched = await fetchResponse.json() as ReviewResponse;
    assert.equal(fetchResponse.status, 200, JSON.stringify(fetched));
    assert.equal(fetched.weekStart, "2026-12-12");
    assert.equal(fetched.weekEnd, "2026-12-18");

    const listResponse = await fetch(`${baseUrl}/weekly-reviews`);
    const listed = await listResponse.json() as ReviewResponse[];
    assert.equal(listResponse.status, 200, JSON.stringify(listed));
    assert.ok(listed.some((review) => review.id === reviewId && review.weekStart === "2026-12-12"));

    const updateResponse = await fetch(`${baseUrl}/weekly-reviews/${reviewId}`, {
      method: "PATCH",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({
        weekStart: "2026-12-13",
        weekEnd: "2026-12-19",
        summary: "A focused week with a clear next step.",
        passages: [{ shareId, feedback: "Continue pausing at the transition." }],
      }),
    });
    const updated = await updateResponse.json() as ReviewResponse;
    assert.equal(updateResponse.status, 200, JSON.stringify(updated));
    assert.equal(updated.weekStart, "2026-12-13");
    assert.equal(updated.weekEnd, "2026-12-19");
    assert.equal(updated.status, "draft");

    const publishResponse = await fetch(`${baseUrl}/weekly-reviews/${reviewId}/publish`, {
      method: "POST",
      headers: { "content-type": "application/json" },
    });
    const published = await publishResponse.json() as ReviewResponse;
    assert.equal(publishResponse.status, 200, JSON.stringify(published));
    assert.equal(published.status, "published");
    assert.equal(published.weekStart, "2026-12-13");
    assert.equal(published.weekEnd, "2026-12-19");
    assert.ok(published.publishedAt);
  } finally {
    server.closeAllConnections();
    await new Promise<void>((resolve) => server.close(() => resolve()));
    if (reviewId) {
      await pool.query("DELETE FROM hc_notifications WHERE target_id=$1", [reviewId]).catch(() => undefined);
      await pool.query("DELETE FROM hc_assessor_reports WHERE id=$1", [reviewId]).catch(() => undefined);
    }
    await pool.query("DELETE FROM hc_feedback_shares WHERE id=$1", [shareId]).catch(() => undefined);
    await pool.query("DELETE FROM hc_learners WHERE user_id=ANY($1::text[])", [[ownerId, reviewerId]]).catch(() => undefined);
  }
});
