import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";

test("accepted-passage session and participant responses persist across database connections", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const ownerId = `test-review-owner-${randomUUID()}`;
  const reviewerId = `test-reviewer-${randomUUID()}`;
  const shareId = randomUUID();
  const sessionId = randomUUID();
  const inviteHash = randomUUID();
  const writer = await pool.connect();
  const observer = await pool.connect();

  try {
    await writer.query("BEGIN");
    await writer.query(
      "INSERT INTO hc_learners(user_id,data) VALUES($1,$2),($3,$4)",
      [ownerId, JSON.stringify({ profile: { displayName: "QA Learner" } }), reviewerId, JSON.stringify({ profile: { displayName: "QA Reviewer" } })],
    );
    await writer.query(
      `INSERT INTO hc_feedback_shares(id,owner_id,reviewer_id,invite_hash,invite_expires_at,revoked,data)
       VALUES($1,$2,$3,$4,$5,false,$6)`,
      [
        shareId, ownerId, reviewerId, inviteHash, new Date("2099-01-01T00:00:00.000Z"),
        JSON.stringify({
          surah: 1, startAyah: 1, endAyah: 7,
          recording: { id: "test-recording", fileName: "practice.webm", contentType: "audio/webm", sizeBytes: 1024, durationSeconds: 12, createdAt: "2026-12-07T12:00:00.000Z", objectPath: "/objects/uploads/test-audio" },
        }),
      ],
    );
    await writer.query(
      `INSERT INTO hc_review_sessions(id,creator_id,kind,feedback_share_id,title,starts_at,ends_at,time_zone,status)
       VALUES($1,$2,'individual',$3,'Persistence check',$4,$5,'Africa/Lagos','pending')`,
      [sessionId, ownerId, shareId, new Date("2099-01-01T10:00:00.000Z"), new Date("2099-01-01T10:30:00.000Z")],
    );
    await writer.query(
      "INSERT INTO hc_review_session_participants(session_id,user_id,response) VALUES($1,$2,'confirmed'),($1,$3,'pending')",
      [sessionId, ownerId, reviewerId],
    );
    await writer.query("COMMIT");

    const beforeResponse = await observer.query(
      `SELECT s.status, share.data->'recording'->>'fileName' AS recording_name,
       p.response FROM hc_review_sessions s
       JOIN hc_feedback_shares share ON share.id=s.feedback_share_id
       JOIN hc_review_session_participants p ON p.session_id=s.id
       WHERE s.id=$1 AND p.user_id=$2`,
      [sessionId, reviewerId],
    );
    assert.deepEqual(beforeResponse.rows[0], {
      status: "pending",
      recording_name: "practice.webm",
      response: "pending",
    });

    await writer.query("BEGIN");
    await writer.query("UPDATE hc_review_session_participants SET response='confirmed',responded_at=now() WHERE session_id=$1 AND user_id=$2", [sessionId, reviewerId]);
    await writer.query("UPDATE hc_review_sessions SET status='confirmed' WHERE id=$1", [sessionId]);
    await writer.query("COMMIT");

    const afterResponse = await observer.query(
      `SELECT s.status,p.response FROM hc_review_sessions s
       JOIN hc_review_session_participants p ON p.session_id=s.id
       WHERE s.id=$1 AND p.user_id=$2`,
      [sessionId, reviewerId],
    );
    assert.deepEqual(afterResponse.rows[0], { status: "confirmed", response: "confirmed" });
  } catch (error) {
    await writer.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await writer.query("DELETE FROM hc_review_sessions WHERE id=$1", [sessionId]).catch(() => undefined);
    await writer.query("DELETE FROM hc_feedback_shares WHERE id=$1", [shareId]).catch(() => undefined);
    await writer.query("DELETE FROM hc_learners WHERE user_id=ANY($1::text[])", [[ownerId, reviewerId]]).catch(() => undefined);
    writer.release();
    observer.release();
    await pool.end();
  }
});
