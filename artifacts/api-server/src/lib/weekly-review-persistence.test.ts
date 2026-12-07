import { test } from "node:test";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import pg from "pg";

test("weekly report, selected passages, learner notes and recipient notification persist across connections", {
  skip: !process.env.DATABASE_URL,
}, async () => {
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL });
  const ownerId = `test-weekly-owner-${randomUUID()}`;
  const reviewerId = `test-weekly-reviewer-${randomUUID()}`;
  const shareId = randomUUID();
  const reportId = randomUUID();
  const noteId = randomUUID();
  const notificationId = randomUUID();
  const writer = await pool.connect();
  const observer = await pool.connect();

  try {
    await writer.query("BEGIN");
    await writer.query(
      "INSERT INTO hc_learners(user_id,data) VALUES($1,$2),($3,$4)",
      [ownerId, JSON.stringify({ profile: { displayName: "QA Learner" } }), reviewerId, JSON.stringify({ profile: { displayName: "QA Assessor" } })],
    );
    await writer.query(
      `INSERT INTO hc_feedback_shares(id,owner_id,reviewer_id,invite_hash,invite_expires_at,revoked,data)
       VALUES($1,$2,$3,$4,$5,false,$6)`,
      [
        shareId, ownerId, reviewerId, randomUUID(), new Date("2099-01-01T00:00:00.000Z"),
        JSON.stringify({ surah: 1, startAyah: 1, endAyah: 7, comments: [], learnerNotes: [] }),
      ],
    );
    await writer.query(
      `INSERT INTO hc_feedback_notes(id,share_id,owner_id,note)
       VALUES($1,$2,$3,'I found the last ayah difficult this week.')`,
      [noteId, shareId, ownerId],
    );
    await writer.query(
      `INSERT INTO hc_assessor_reports(id,owner_id,reviewer_id,week_start,week_end,status,summary)
       VALUES($1,$2,$3,'2026-12-07','2026-12-13','published','Good consistency with a careful return to the ending.')`,
      [reportId, ownerId, reviewerId],
    );
    await writer.query(
      `INSERT INTO hc_assessor_report_passages(report_id,share_id,feedback)
       VALUES($1,$2,'Pause at the transition before continuing.')`,
      [reportId, shareId],
    );
    await writer.query(
      `INSERT INTO hc_notifications(id,recipient_id,actor_id,kind,target_type,target_id,event_key)
       VALUES($1,$2,$3,'weekly_review_published','weekly_review',$4,$5)`,
      [notificationId, ownerId, reviewerId, reportId, `weekly-review:${reportId}`],
    );
    await writer.query("COMMIT");

    const persisted = await observer.query(
      `SELECT r.status,r.week_start::text,r.week_end::text,rp.feedback,n.note,
        notification.kind,notification.target_id
       FROM hc_assessor_reports r
       JOIN hc_assessor_report_passages rp ON rp.report_id=r.id
       JOIN hc_feedback_notes n ON n.share_id=rp.share_id
       JOIN hc_notifications notification ON notification.target_id=r.id
       WHERE r.id=$1 AND n.id=$2 AND notification.id=$3`,
      [reportId, noteId, notificationId],
    );
    assert.deepEqual(persisted.rows[0], {
      status: "published",
      week_start: "2026-12-07",
      week_end: "2026-12-13",
      feedback: "Pause at the transition before continuing.",
      note: "I found the last ayah difficult this week.",
      kind: "weekly_review_published",
      target_id: reportId,
    });

    await writer.query(
      "UPDATE hc_feedback_shares SET revoked=true WHERE id=$1",
      [shareId],
    );
    const retained = await observer.query(
      `SELECT r.status,share.revoked,notification.read_at
       FROM hc_assessor_reports r
       JOIN hc_assessor_report_passages rp ON rp.report_id=r.id
       JOIN hc_feedback_shares share ON share.id=rp.share_id
       JOIN hc_notifications notification ON notification.target_id=r.id
       WHERE r.id=$1 AND notification.id=$2`,
      [reportId, notificationId],
    );
    assert.deepEqual(retained.rows[0], { status: "published", revoked: true, read_at: null });
  } catch (error) {
    await writer.query("ROLLBACK").catch(() => undefined);
    throw error;
  } finally {
    await writer.query("DELETE FROM hc_notifications WHERE id=$1", [notificationId]).catch(() => undefined);
    await writer.query("DELETE FROM hc_assessor_reports WHERE id=$1", [reportId]).catch(() => undefined);
    await writer.query("DELETE FROM hc_feedback_notes WHERE id=$1", [noteId]).catch(() => undefined);
    await writer.query("DELETE FROM hc_feedback_shares WHERE id=$1", [shareId]).catch(() => undefined);
    await writer.query("DELETE FROM hc_learners WHERE user_id=ANY($1::text[])", [[ownerId, reviewerId]]).catch(() => undefined);
    writer.release();
    observer.release();
    await pool.end();
  }
});
