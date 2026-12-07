import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import { parseStream } from "music-metadata";
import {
  CompleteFeedbackRecordingUploadBody,
  CompleteFeedbackRecordingUploadParams,
  CompleteFeedbackRecordingUploadResponse,
  DeleteFeedbackRecordingParams,
  DeleteFeedbackRecordingResponse,
  GetFeedbackRecordingParams,
  RequestFeedbackRecordingUploadBody,
  RequestFeedbackRecordingUploadParams,
  RequestFeedbackRecordingUploadResponse,
  type FeedbackShare,
} from "@workspace/api-zod";
import {
  canPlayFeedbackRecording,
  canUploadFeedbackRecording,
  MAX_FEEDBACK_RECORDING_BYTES,
  parseAudioRange,
  recordingContentDisposition,
  sanitizeRecordingFileName,
  validateFeedbackRecordingIntent,
  validateFeedbackRecordingMetadata,
} from "../lib/feedback-recording-policy";
import { feedbackShareWithNotes, feedbackUnavailable, type ShareRow, type StoredFeedbackRecording } from "./feedback";
import { handle, protect, uid } from "../lib/http";
import { ObjectNotFoundError, ObjectStorageService } from "../lib/objectStorage";
import { transact } from "../lib/learning-store";
import { createUserNotification } from "../lib/notification-store";
import { pool } from "@workspace/db";

const router: IRouter = Router();
const storage = new ObjectStorageService();
const UPLOAD_TTL_MS = 15 * 60 * 1000;

function temporaryStorageError() {
  return Object.assign(new Error("Private audio storage is temporarily unavailable. Please try again."), { status: 503 });
}

type UploadRow = {
  id: string;
  share_id: string;
  owner_id: string;
  object_path: string;
  file_name: string;
  content_type: string;
  size_bytes: number;
  upload_expires_at: Date;
};

type ShareWithRecording = ShareRow & { data: ShareRow["data"] & { recording?: StoredFeedbackRecording | null } };

function asShareRow(row: any): ShareWithRecording {
  return row as ShareWithRecording;
}

async function removePrivateObject(objectPath: string) {
  try {
    const file = await storage.getObjectEntityFile(objectPath);
    await file.delete({ ignoreNotFound: true });
  } catch (error) {
    if (error instanceof ObjectNotFoundError) return;
    throw temporaryStorageError();
  }
}

export async function cleanupExpiredRecordingUploads() {
  const { rows } = await pool.query(
    "SELECT id,object_path FROM hc_feedback_recording_uploads WHERE upload_expires_at < now() ORDER BY upload_expires_at LIMIT 50",
  );
  let removed = 0;
  for (const row of rows as { id: string; object_path: string }[]) {
    await removePrivateObject(row.object_path);
    const result = await pool.query(
      "DELETE FROM hc_feedback_recording_uploads WHERE id=$1 AND upload_expires_at < now()",
      [row.id],
    );
    removed += result.rowCount ?? 0;
  }
  return removed;
}

router.post("/feedback/:id/recording/upload-url", protect, handle(async (req, res) => {
  const { id } = RequestFeedbackRecordingUploadParams.parse(req.params);
  const input = RequestFeedbackRecordingUploadBody.parse(req.body);
  const contentType = validateFeedbackRecordingIntent(input.contentType, input.sizeBytes);
  const userId = uid(req);

  const result = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE id=$1 FOR UPDATE", [id]);
    const share = rows[0] as ShareRow | undefined;
    if (!share || !canUploadFeedbackRecording(share, userId)) throw feedbackUnavailable();

    const pending = await client.query("SELECT COUNT(*)::integer AS count FROM hc_feedback_recording_uploads WHERE share_id=$1 AND owner_id=$2 AND upload_expires_at >= now()", [id, userId]);
    if (pending.rows[0].count >= 3) throw Object.assign(new Error("Finish or retry an existing upload before starting another"), { status: 429 });

    const uploadURL = await storage.getObjectEntityUploadURL();
    const objectPath = storage.normalizeObjectEntityPath(uploadURL);
    if (!objectPath.startsWith("/objects/uploads/")) throw new Error("Could not prepare a private audio upload");
    const uploadId = randomUUID();
    const expiresAt = new Date(Date.now() + UPLOAD_TTL_MS);
    await client.query(
      "INSERT INTO hc_feedback_recording_uploads(id,share_id,owner_id,object_path,file_name,content_type,size_bytes,upload_expires_at) VALUES($1,$2,$3,$4,$5,$6,$7,$8)",
      [uploadId, id, userId, objectPath, sanitizeRecordingFileName(input.fileName), contentType, input.sizeBytes, expiresAt],
    );
    return { uploadId, uploadURL, expiresAt };
  });

  res.json(RequestFeedbackRecordingUploadResponse.parse(result));
}));

router.post("/feedback/:id/recording/complete", protect, handle(async (req, res) => {
  const { id } = CompleteFeedbackRecordingUploadParams.parse(req.params);
  const { uploadId } = CompleteFeedbackRecordingUploadBody.parse(req.body);
  const userId = uid(req);

  const upload = await transact(userId, async client => {
    const { rows } = await client.query(
      `SELECT u.* FROM hc_feedback_recording_uploads u
       JOIN hc_feedback_shares s ON s.id=u.share_id
       WHERE u.id=$1 AND u.share_id=$2 AND u.owner_id=$3 AND s.owner_id=$3 AND NOT s.revoked
       FOR UPDATE OF u,s`,
      [uploadId, id, userId],
    );
    const row: UploadRow | undefined = rows[0];
    if (!row) throw feedbackUnavailable();
    if (new Date(row.upload_expires_at).getTime() < Date.now()) {
      throw new Error("This upload has expired. Choose the audio again to retry.");
    }
    return row;
  });

  let file;
  let objectMetadata;
  try {
    file = await storage.getObjectEntityFile(upload.object_path);
    [objectMetadata] = await file.getMetadata();
  } catch (error) {
    if (error instanceof ObjectNotFoundError) throw new Error("The uploaded audio was not found. Choose the file again.");
    req.log.error({ err: error, shareId: id }, "Private audio metadata could not be read");
    throw temporaryStorageError();
  }
  const sizeBytes = Number(objectMetadata.size);
  if (!Number.isSafeInteger(sizeBytes) || sizeBytes !== upload.size_bytes || sizeBytes > MAX_FEEDBACK_RECORDING_BYTES) {
    throw new Error("The uploaded audio size did not match. Please choose the file again.");
  }
  const storedContentType = String(objectMetadata.contentType ?? "").split(";", 1)[0]!.trim().toLowerCase();
  if (storedContentType !== upload.content_type) {
    throw new Error("The uploaded audio format did not match. Please choose the file again.");
  }

  let durationSeconds: number | undefined;
  const audioStream = file.createReadStream();
  try {
    const metadata = await parseStream(audioStream, { mimeType: upload.content_type, size: sizeBytes }, { duration: true });
    durationSeconds = metadata.format.duration;
  } catch {
    throw new Error("We could not read the audio duration. Try exporting it as MP3, M4A, WAV, OGG or WebM.");
  } finally {
    audioStream.destroy();
  }
  validateFeedbackRecordingMetadata({ contentType: storedContentType, sizeBytes, durationSeconds });

  let previousObjectPath: string | null = null;
  const share = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE id=$1 FOR UPDATE", [id]);
    const row = rows[0] ? asShareRow(rows[0]) : undefined;
    if (!row || !canUploadFeedbackRecording(row, userId)) throw feedbackUnavailable();
    const pending = await client.query(
      "SELECT * FROM hc_feedback_recording_uploads WHERE id=$1 AND share_id=$2 AND owner_id=$3 FOR UPDATE",
      [uploadId, id, userId],
    );
    const pendingRow: UploadRow | undefined = pending.rows[0];
    if (!pendingRow || pendingRow.object_path !== upload.object_path || new Date(pendingRow.upload_expires_at).getTime() < Date.now()) {
      throw new Error("This upload expired or changed. Choose the audio again to retry.");
    }

    previousObjectPath = row.data.recording?.objectPath ?? null;
    row.data.recording = {
      id: uploadId,
      fileName: upload.file_name,
      contentType: storedContentType,
      sizeBytes,
      durationSeconds: Number(durationSeconds!.toFixed(2)),
      createdAt: new Date().toISOString(),
      objectPath: upload.object_path,
    };
    await client.query("UPDATE hc_feedback_shares SET data=$2 WHERE id=$1", [id, JSON.stringify(row.data)]);
    await client.query("DELETE FROM hc_feedback_recording_uploads WHERE id=$1", [uploadId]);
    if (row.reviewer_id) {
      await createUserNotification(client, {
        recipientId: row.reviewer_id,
        actorId: userId,
        kind: "learner_recording_uploaded",
        targetType: "feedback_share",
        targetId: id,
        eventKey: `learner-recording:${uploadId}`,
      });
    }
    return feedbackShareWithNotes(client, row, userId);
  });

  if (previousObjectPath && previousObjectPath !== upload.object_path) {
    try {
      await removePrivateObject(previousObjectPath);
    } catch (error) {
      req.log.warn({ err: error, shareId: id }, "Replaced feedback audio could not be removed from storage");
    }
  }
  res.json(CompleteFeedbackRecordingUploadResponse.parse(share));
}));

router.get("/feedback/:id/recording", protect, handle(async (req, res) => {
  const { id } = GetFeedbackRecordingParams.parse(req.params);
  const userId = uid(req);
  const storedRecording = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE id=$1", [id]);
    const row: ShareWithRecording | undefined = rows[0] ? asShareRow(rows[0]) : undefined;
    if (!row || !canPlayFeedbackRecording(row, userId) || !row.data.recording) throw feedbackUnavailable();
    return row.data.recording;
  });

  try {
    const file = await storage.getObjectEntityFile(storedRecording.objectPath);
    const [objectMetadata] = await file.getMetadata();
    const size = Number(objectMetadata.size);
    if (!Number.isSafeInteger(size) || size < 1 || size > MAX_FEEDBACK_RECORDING_BYTES) throw feedbackUnavailable();

    const range = parseAudioRange(req.get("range"), size);
    res.setHeader("Content-Type", storedRecording.contentType);
    res.setHeader("Content-Disposition", recordingContentDisposition(storedRecording.fileName));
    res.setHeader("Accept-Ranges", "bytes");
    res.setHeader("Cache-Control", "private, no-store, no-cache, max-age=0, must-revalidate");
    res.setHeader("X-Content-Type-Options", "nosniff");

    if (range.kind === "invalid") {
      res.status(416).setHeader("Content-Range", `bytes */${size}`);
      res.end();
      return;
    }

    const start = range.kind === "range" ? range.start : 0;
    const end = range.kind === "range" ? range.end : size - 1;
    res.setHeader("Content-Length", String(end - start + 1));
    if (range.kind === "range") {
      res.status(206);
      res.setHeader("Content-Range", `bytes ${start}-${end}/${size}`);
    }

    const stream = file.createReadStream(range.kind === "range" ? { start, end } : undefined);
    stream.on("error", (error) => {
      req.log.error({ err: error, shareId: id }, "Feedback audio stream failed");
      if (!res.headersSent) res.status(500).json({ error: "Audio could not be played" });
      else res.destroy();
    });
    stream.pipe(res);
  } catch (error) {
    if (error instanceof ObjectNotFoundError) throw feedbackUnavailable();
    req.log.error({ err: error, shareId: id }, "Private audio could not be streamed");
    throw temporaryStorageError();
  }
}));

router.delete("/feedback/:id/recording", protect, handle(async (req, res) => {
  const { id } = DeleteFeedbackRecordingParams.parse(req.params);
  const userId = uid(req);
  const storedRecording = await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE id=$1 FOR UPDATE", [id]);
    const row: ShareWithRecording | undefined = rows[0] ? asShareRow(rows[0]) : undefined;
    if (!row || row.owner_id !== userId) throw feedbackUnavailable();
    return row.data.recording ?? null;
  });

  if (storedRecording) await removePrivateObject(storedRecording.objectPath);
  await transact(userId, async client => {
    const { rows } = await client.query("SELECT * FROM hc_feedback_shares WHERE id=$1 AND owner_id=$2 FOR UPDATE", [id, userId]);
    const row: ShareWithRecording | undefined = rows[0] ? asShareRow(rows[0]) : undefined;
    if (!row) throw feedbackUnavailable();
    if (row.data.recording?.id === storedRecording?.id) {
      row.data.recording = null;
      await client.query("UPDATE hc_feedback_shares SET data=$2 WHERE id=$1", [id, JSON.stringify(row.data)]);
    }
    await client.query("DELETE FROM hc_feedback_recording_uploads WHERE share_id=$1 AND owner_id=$2", [id, userId]);
  });

  res.json(DeleteFeedbackRecordingResponse.parse({ deleted: true }));
}));

export default router;
