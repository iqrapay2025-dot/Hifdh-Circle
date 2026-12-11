import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import {
  CancelReviewSessionParams,
  CancelReviewSessionResponse,
  CreateReviewSessionBody,
  CreateReviewSessionResponse,
  GetReviewSessionsResponse,
  RespondToReviewSessionBody,
  RespondToReviewSessionParams,
  RespondToReviewSessionResponse,
  type ReviewSession,
} from "@workspace/api-zod";
import { canReadFeedback } from "../lib/feedback-policy";
import {
  canProposeIndividualReview,
  canRespondToReviewSession,
  currentCircleParticipantIds,
  deriveReviewSessionStatus,
  effectiveReviewSessionStatus,
  validateReviewSessionTimeZone,
  validateReviewSessionWindow,
} from "../lib/review-session-policy";
import { handle, protect, uid } from "../lib/http";
import { loadLearner, transact } from "../lib/learning-store";
import { createUserNotification } from "../lib/notification-store";

const router: IRouter = Router();
const unavailable = () => Object.assign(new Error("This review session is unavailable or access has changed"), { status: 404 });

type SessionRow = {
  id: string;
  creator_id: string;
  kind: "individual" | "circle";
  feedback_share_id: string | null;
  circle_id: string | null;
  title: string;
  starts_at: Date;
  ends_at: Date;
  time_zone: string;
  status: "pending" | "confirmed" | "declined" | "cancelled";
  created_at: Date;
};

type ParticipantRow = { user_id: string; response: "pending" | "confirmed" | "declined" };
type SessionScope = {
  activeParticipantIds: string[];
  circleName: string | null;
  passage: { surah: number; startAyah: number; endAyah: number } | null;
};

async function loadSessionScope(client: any, session: SessionRow, userId: string): Promise<SessionScope | null> {
  if (session.kind === "individual" && session.feedback_share_id) {
    const { rows } = await client.query(
      "SELECT owner_id,reviewer_id,revoked,data FROM hc_feedback_shares WHERE id=$1",
      [session.feedback_share_id],
    );
    const share = rows[0];
    if (!share || !canReadFeedback(share, userId) || !share.reviewer_id) return null;
    return {
      activeParticipantIds: [share.owner_id, share.reviewer_id],
      circleName: null,
      passage: {
        surah: Number(share.data.surah),
        startAyah: Number(share.data.startAyah),
        endAyah: Number(share.data.endAyah),
      },
    };
  }

  if (session.kind === "circle" && session.circle_id) {
    const { rows } = await client.query("SELECT data FROM hc_circles WHERE id=$1", [session.circle_id]);
    const circle = rows[0]?.data;
    const activeParticipantIds = circle ? currentCircleParticipantIds(circle.members ?? [], userId) : null;
    if (!circle || !activeParticipantIds) return null;
    return {
      activeParticipantIds,
      circleName: circle.name,
      passage: null,
    };
  }
  return null;
}

async function sessionView(client: any, session: SessionRow, userId: string): Promise<ReviewSession> {
  const scope = await loadSessionScope(client, session, userId);
  if (!scope) throw unavailable();

  const { rows } = await client.query(
    "SELECT user_id,response FROM hc_review_session_participants WHERE session_id=$1 ORDER BY user_id",
    [session.id],
  );
  const participants = (rows as ParticipantRow[]).filter((participant) => scope.activeParticipantIds.includes(participant.user_id));
  if (!participants.some((participant) => participant.user_id === userId)) throw unavailable();

  const profileIds = [...new Set([session.creator_id, ...participants.map((participant) => participant.user_id)])];
  const profiles = await client.query("SELECT user_id,data FROM hc_learners WHERE user_id=ANY($1::text[])", [profileIds]);
  const displayName = (id: string) =>
    String(profiles.rows.find((profile: any) => profile.user_id === id)?.data?.profile?.displayName || "Learner");

  const derived = session.status === "cancelled" || session.status === "declined"
    ? session.status
    : deriveReviewSessionStatus(participants.map((participant) => participant.response));

  return CreateReviewSessionResponse.parse({
    id: session.id,
    kind: session.kind,
    title: session.title,
    startsAt: new Date(session.starts_at).toISOString(),
    endsAt: new Date(session.ends_at).toISOString(),
    timeZone: session.time_zone,
    status: effectiveReviewSessionStatus(derived, session.ends_at),
    creatorName: displayName(session.creator_id),
    createdAt: new Date(session.created_at).toISOString(),
    circleName: scope.circleName,
    passage: scope.passage,
    participants: participants.map((participant) => ({
      displayName: displayName(participant.user_id),
      response: participant.response,
      isCurrentUser: participant.user_id === userId,
    })),
  });
}

async function getSession(client: any, sessionId: string): Promise<SessionRow | undefined> {
  const { rows } = await client.query("SELECT * FROM hc_review_sessions WHERE id=$1 FOR UPDATE", [sessionId]);
  return rows[0] as SessionRow | undefined;
}

router.get("/review-sessions", protect, handle(async (req, res) => {
  const userId = uid(req);
  const sessions = await transact(userId, async client => {
    const { rows } = await client.query(
      `SELECT s.* FROM hc_review_sessions s
       JOIN hc_review_session_participants p ON p.session_id=s.id
       WHERE p.user_id=$1
       ORDER BY s.starts_at ASC,s.created_at DESC`,
      [userId],
    );
    const visible: ReviewSession[] = [];
    for (const row of rows as SessionRow[]) {
      try {
        visible.push(await sessionView(client, row, userId));
      } catch (error: any) {
        if (error.status !== 404) throw error;
      }
    }
    return visible;
  });
  res.json(GetReviewSessionsResponse.parse(sessions));
}));

router.post("/review-sessions", protect, handle(async (req, res) => {
  const input = CreateReviewSessionBody.parse(req.body);
  validateReviewSessionWindow(input.startsAt, input.endsAt);
  validateReviewSessionTimeZone(input.timeZone);
  const userId = uid(req);
  const title = input.title.trim();
  if (!title) throw new Error("Give the session a short title.");

  const session = await transact(userId, async client => {
    let participantIds: string[] = [];
    let feedbackShareId: string | null = null;
    let circleId: string | null = null;

    if (input.kind === "individual") {
      if (!input.feedbackShareId || input.circleId) throw new Error("Choose one accepted reviewer relationship.");
      const { rows } = await client.query("SELECT owner_id,reviewer_id,revoked FROM hc_feedback_shares WHERE id=$1 FOR UPDATE", [input.feedbackShareId]);
      const share = rows[0];
      if (!share || !canProposeIndividualReview(share, userId)) {
        throw new Error("Only you and an accepted reviewer can schedule this passage.");
      }
      participantIds = [share.owner_id, share.reviewer_id];
      feedbackShareId = input.feedbackShareId;
    } else {
      if (!input.circleId || input.feedbackShareId) throw new Error("Choose one of your current circles.");
      const { rows } = await client.query(
        "SELECT data FROM hc_circles WHERE id=$1 AND data->'members' @> $2::jsonb FOR UPDATE",
        [input.circleId, JSON.stringify([{ userId }])],
      );
      const circle = rows[0]?.data;
      if (!circle) throw new Error("Only current circle members can schedule a circle class.");
      const currentParticipants = currentCircleParticipantIds(circle.members ?? [], userId);
      if (!currentParticipants) throw new Error("Only current circle members can schedule a circle class.");
      participantIds = currentParticipants;
      if (participantIds.length < 2) throw new Error("Invite at least one other person before scheduling a circle class.");
      circleId = input.circleId;
    }

    if (!participantIds.includes(userId)) throw new Error("You must be a participant to propose this session.");
    for (const participantId of participantIds) await loadLearner(client, participantId);

    const id = randomUUID();
    const { rows } = await client.query(
      `INSERT INTO hc_review_sessions(id,creator_id,kind,feedback_share_id,circle_id,title,starts_at,ends_at,time_zone,status)
       VALUES($1,$2,$3,$4,$5,$6,$7,$8,$9,'pending') RETURNING *`,
      [id, userId, input.kind, feedbackShareId, circleId, title, new Date(input.startsAt), new Date(input.endsAt), input.timeZone],
    );
    for (const participantId of participantIds) {
      const isCreator = participantId === userId;
      await client.query(
        "INSERT INTO hc_review_session_participants(session_id,user_id,response,responded_at) VALUES($1,$2,$3,$4)",
        [id, participantId, isCreator ? "confirmed" : "pending", isCreator ? new Date() : null],
      );
      if (!isCreator) {
        await createUserNotification(client, {
          recipientId: participantId,
          actorId: userId,
          kind: "review_session_proposed",
          targetType: "review_session",
          targetId: id,
          eventKey: `review-session-proposed:${id}:${participantId}`,
        });
      }
    }
    const created = await getSession(client, id);
    return sessionView(client, created ?? rows[0], userId);
  });

  res.status(201).json(CreateReviewSessionResponse.parse(session));
}));

router.post("/review-sessions/:id/response", protect, handle(async (req, res) => {
  const { id } = RespondToReviewSessionParams.parse(req.params);
  const { response } = RespondToReviewSessionBody.parse(req.body);
  const userId = uid(req);
  const updated = await transact(userId, async client => {
    const session = await getSession(client, id);
    if (!session) throw unavailable();
    const scope = await loadSessionScope(client, session, userId);
    if (!scope || !canRespondToReviewSession({
      status: session.status,
      startsAt: session.starts_at,
      isParticipant: scope.activeParticipantIds.includes(userId),
      isCurrentMember: scope.activeParticipantIds.includes(userId),
    })) throw unavailable();

    const { rows } = await client.query(
      "SELECT response FROM hc_review_session_participants WHERE session_id=$1 AND user_id=$2 FOR UPDATE",
      [id, userId],
    );
    if (!rows[0]) throw unavailable();
    await client.query(
      "UPDATE hc_review_session_participants SET response=$3,responded_at=now() WHERE session_id=$1 AND user_id=$2",
      [id, userId, response],
    );
    const participants = await client.query("SELECT user_id,response FROM hc_review_session_participants WHERE session_id=$1", [id]);
    const activeResponses = (participants.rows as ParticipantRow[])
      .filter((participant) => scope.activeParticipantIds.includes(participant.user_id))
      .map((participant) => participant.user_id === userId ? response : participant.response);
    const status = deriveReviewSessionStatus(activeResponses);
    await client.query("UPDATE hc_review_sessions SET status=$2 WHERE id=$1", [id, status]);
    const current = await getSession(client, id);
    return sessionView(client, current ?? session, userId);
  });
  res.json(RespondToReviewSessionResponse.parse(updated));
}));

router.post("/review-sessions/:id/cancel", protect, handle(async (req, res) => {
  const { id } = CancelReviewSessionParams.parse(req.params);
  const userId = uid(req);
  const updated = await transact(userId, async client => {
    const session = await getSession(client, id);
    if (!session || session.status === "cancelled" || session.status === "declined" ||
      new Date(session.starts_at).getTime() <= Date.now()) throw unavailable();
    const scope = await loadSessionScope(client, session, userId);
    if (!scope || !scope.activeParticipantIds.includes(userId)) throw unavailable();
    const participant = await client.query(
      "SELECT 1 FROM hc_review_session_participants WHERE session_id=$1 AND user_id=$2",
      [id, userId],
    );
    if (!participant.rows[0]) throw unavailable();
    await client.query("UPDATE hc_review_sessions SET status='cancelled' WHERE id=$1", [id]);
    const current = await getSession(client, id);
    return sessionView(client, current ?? { ...session, status: "cancelled" }, userId);
  });
  res.json(CancelReviewSessionResponse.parse(updated));
}));

export default router;
