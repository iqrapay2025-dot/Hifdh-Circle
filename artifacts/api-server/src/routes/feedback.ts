import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import {
  AcceptFeedbackInviteBody, AcceptFeedbackInviteResponse, AddLearnerPassageNoteBody, AddLearnerPassageNoteParams, AddLearnerPassageNoteResponse, AddTeacherFeedbackBody, AddTeacherFeedbackResponse,
  CreateFeedbackShareBody, CreateFeedbackShareResponse, GetFeedbackSharesResponse,
  RevokeFeedbackShareResponse, RevokeFeedbackShareParams, AddTeacherFeedbackParams,
  type FeedbackRecording, type FeedbackShare, type LearnerPassageNote, type TeacherComment,
} from "@workspace/api-zod";
import { canReadFeedback, canWriteFeedback, canWriteLearnerPassageNote } from "../lib/feedback-policy";
import { feedbackRelationshipKey } from "../lib/feedback-relationship";
import { handle, limitInviteAttempts, protect, uid } from "../lib/http";
import { hashInvite, inviteCode, inviteExpiry, loadLearner, transact } from "../lib/learning-store";
import { createUserNotification } from "../lib/notification-store";

const router: IRouter = Router();
export type StoredFeedbackRecording = FeedbackRecording & { objectPath: string };
export type ShareData = Pick<FeedbackShare, "learnerName" | "reviewerName" | "surah" | "startAyah" | "endAyah" | "message"> & {
  revisionId: string;
  comments: TeacherComment[];
  recording?: StoredFeedbackRecording | null;
};
export type ShareRow = {
  id: string; owner_id: string; reviewer_id: string | null; revoked: boolean;
  data: ShareData; created_at: Date; invite_expires_at: Date;
};
export const feedbackUnavailable = () => Object.assign(new Error("This feedback passage is unavailable or access was revoked"), { status: 404 });

export function feedbackShareView(row: ShareRow, userId: string): FeedbackShare {
  if (!canReadFeedback(row, userId)) throw feedbackUnavailable();
  const storedRecording = row.data.recording ?? null;
  const relationshipKey = row.reviewer_id ? feedbackRelationshipKey(row.owner_id, row.reviewer_id) : null;
  return {
    id: row.id, owner: row.owner_id === userId, relationshipKey, learnerName: row.data.learnerName, reviewerName: row.data.reviewerName,
    surah: row.data.surah, startAyah: row.data.startAyah, endAyah: row.data.endAyah, message: row.data.message,
    comments: row.data.comments, createdAt: row.created_at.toISOString(), inviteExpiresAt: row.invite_expires_at.toISOString(),
    revoked: row.revoked, accepted: !!row.reviewer_id, learnerNotes: [],
    recording: storedRecording ? {
      id: storedRecording.id, fileName: storedRecording.fileName, contentType: storedRecording.contentType,
      sizeBytes: storedRecording.sizeBytes, durationSeconds: storedRecording.durationSeconds, createdAt: storedRecording.createdAt,
    } : null,
  };
}

export async function feedbackShareWithNotes(client: { query: (text: string, values?: unknown[]) => Promise<{ rows: any[] }> }, row: ShareRow, userId: string) {
  const share = feedbackShareView(row, userId);
  const { rows } = await client.query(
    "SELECT id,note,created_at FROM hc_feedback_notes WHERE share_id=$1 ORDER BY created_at ASC,id ASC",
    [row.id],
  );
  share.learnerNotes = rows.map((note) => ({
    id: note.id,
    note: note.note,
    createdAt: new Date(note.created_at),
  })) satisfies LearnerPassageNote[];
  return share;
}

router.get("/feedback", protect, handle(async (req, res) => {
  const userId = uid(req);
  const result = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE owner_id=$1 OR (reviewer_id=$1 AND NOT revoked) ORDER BY created_at DESC", [userId]);
    return Promise.all(rows.map((row) => feedbackShareWithNotes(client, row, userId)));
  });
  res.json(GetFeedbackSharesResponse.parse(result));
}));

router.post("/feedback", protect, handle(async (req, res) => {
  const input = CreateFeedbackShareBody.parse(req.body);
  const userId = uid(req);
  const code = inviteCode();
  const result = await transact(userId, async client => {
    const learner = await loadLearner(client, userId);
    const revision = learner.revisions.find(r => r.id === input.revisionId);
    if (!revision) throw Object.assign(new Error("Select one of your own memorised passages"), { status: 404 });
    const count = await client.query("SELECT COUNT(*)::integer AS count FROM hc_feedback_shares WHERE owner_id=$1 AND NOT revoked", [userId]);
    if (count.rows[0].count >= 100) throw new Error("Revoke an existing invitation before creating another");
    const data: ShareData = {
      revisionId: revision.id, surah: revision.surah, startAyah: revision.startAyah, endAyah: revision.endAyah,
      learnerName: learner.profile.displayName, reviewerName: "", message: input.message?.trim() ?? "", comments: [], recording: null,
    };
    const { rows } = await client.query("INSERT INTO hc_feedback_shares(id,owner_id,invite_hash,invite_expires_at,data) VALUES($1,$2,$3,$4,$5) RETURNING *", [randomUUID(), userId, hashInvite(code), inviteExpiry(), JSON.stringify(data)]);
    return feedbackShareWithNotes(client, rows[0], userId);
  });
  res.status(201).json(CreateFeedbackShareResponse.parse({ share: result, code }));
}));

router.post("/feedback/join", protect, handle(async (req, res) => {
  const userId = uid(req);
  limitInviteAttempts(userId);
  const { code } = AcceptFeedbackInviteBody.parse(req.body);
  const result = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE invite_hash=$1 FOR UPDATE", [hashInvite(code)]);
    const row: ShareRow | undefined = rows[0];
    if (!row || row.revoked || (row.reviewer_id && row.reviewer_id !== userId)) throw new Error("This invitation is invalid, already used or revoked");
    if (row.owner_id === userId) throw new Error("This is your invitation. Share it privately with your trusted reviewer.");
    if (row.reviewer_id === userId) return feedbackShareWithNotes(client, row, userId);
    if (row.invite_expires_at.getTime() < Date.now()) throw new Error("This invitation has expired. Ask the learner for a new invitation.");
    const reviewer = await loadLearner(client, userId);
    row.reviewer_id = userId;
    row.data.reviewerName = reviewer.profile.displayName;
    await client.query("UPDATE hc_feedback_shares SET reviewer_id=$2,data=$3 WHERE id=$1", [row.id, userId, JSON.stringify(row.data)]);
    return feedbackShareWithNotes(client, row, userId);
  });
  res.json(AcceptFeedbackInviteResponse.parse(result));
}));

router.post("/feedback/:id/revoke", protect, handle(async (req, res) => {
  const { id } = RevokeFeedbackShareParams.parse(req.params);
  const userId = uid(req);
  const result = await transact(userId, async client => {
    const { rows } = await client.query("UPDATE hc_feedback_shares SET revoked=true WHERE id=$1 AND owner_id=$2 RETURNING *", [id, userId]);
    if (!rows[0]) throw feedbackUnavailable();
    return feedbackShareWithNotes(client, rows[0], userId);
  });
  res.json(RevokeFeedbackShareResponse.parse(result));
}));

router.post("/feedback/:id/notes", protect, handle(async (req, res) => {
  const { id } = AddLearnerPassageNoteParams.parse(req.params);
  const { note } = AddLearnerPassageNoteBody.parse(req.body);
  const trimmedNote = note.trim();
  if (trimmedNote.length < 3) throw new Error("Please write at least three characters in your note.");
  const userId = uid(req);
  const share = await transact(userId, async client => {
    const { rows } = await client.query(
      "SELECT * FROM hc_feedback_shares WHERE id=$1 AND owner_id=$2 AND reviewer_id IS NOT NULL AND NOT revoked FOR UPDATE",
      [id, userId],
    );
    const row: ShareRow | undefined = rows[0];
    if (!row || !canWriteLearnerPassageNote(row, userId)) throw feedbackUnavailable();
    const count = await client.query("SELECT COUNT(*)::integer AS count FROM hc_feedback_notes WHERE share_id=$1", [id]);
    if (count.rows[0].count >= 100) throw new Error("This passage has reached its note limit. Add your next note to a new shared passage.");
    const noteId = randomUUID();
    await client.query(
      "INSERT INTO hc_feedback_notes(id,share_id,owner_id,note) VALUES($1,$2,$3,$4)",
      [noteId, id, userId, trimmedNote],
    );
    await createUserNotification(client, {
      recipientId: row.reviewer_id!,
      actorId: userId,
      kind: "learner_note_added",
      targetType: "feedback_share",
      targetId: id,
      eventKey: `learner-note:${noteId}`,
    });
    return feedbackShareWithNotes(client, row, userId);
  });
  res.status(201).json(AddLearnerPassageNoteResponse.parse(share));
}));

router.post("/feedback/:id/comments", protect, handle(async (req, res) => {
  const { id } = AddTeacherFeedbackParams.parse(req.params);
  const { comment } = AddTeacherFeedbackBody.parse(req.body);
  if (comment.trim().length < 3) throw new Error("Please write at least three characters of feedback");
  const userId = uid(req);
  const result = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE id=$1 AND reviewer_id=$2 AND NOT revoked FOR UPDATE", [id, userId]);
    const row: ShareRow | undefined = rows[0];
    if (!row || !canWriteFeedback(row, userId)) throw feedbackUnavailable();
    if (row.data.comments.length >= 200) throw new Error("This passage has reached its feedback limit. Ask the learner for a new invitation.");
    const reviewer = await loadLearner(client, userId);
    const commentId = randomUUID();
    row.data.comments.push({ id: commentId, authorName: reviewer.profile.displayName, comment: comment.trim(), createdAt: new Date().toISOString() });
    await client.query("UPDATE hc_feedback_shares SET data=$2 WHERE id=$1", [id, JSON.stringify(row.data)]);
    await createUserNotification(client, {
      recipientId: row.owner_id,
      actorId: userId,
      kind: "teacher_feedback_added",
      targetType: "feedback_share",
      targetId: id,
      eventKey: `teacher-feedback:${commentId}`,
    });
    return feedbackShareWithNotes(client, row, userId);
  });
  res.status(201).json(AddTeacherFeedbackResponse.parse(result));
}));

export default router;
