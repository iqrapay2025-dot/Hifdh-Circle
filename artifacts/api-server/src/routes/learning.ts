import { Router, type IRouter } from "express";
import { randomUUID } from "node:crypto";
import {
  GetLearningResponse, UpdateProfileBody, UpdateProfileResponse, CreatePlanBody, CreatePlanResponse,
  UpdatePlanBody, UpdatePlanResponse, CompleteMemorisationBody, CompleteMemorisationResponse, ReviewRevisionBody, ReviewRevisionResponse,
  CreateCircleBody, CreateCircleResponse, JoinCircleBody, JoinCircleResponse, UpdateCircleBody, UpdateCircleResponse,
  GetChaptersResponse, GetRecitersResponse, GetPassageQueryParams, GetPassageResponse, CreateReportBody,
} from "@workspace/api-zod";
import { normalizeReviewIntervals } from "@workspace/api-zod";
import { getChapters, getPassage, getReciters, validateRange } from "../lib/quran";
import { aggregate, circleView, event, findPlan, getLearning, hashInvite, inviteCode, inviteExpiry, mutateLearner, transact, validateProfile, type StoredCircle } from "../lib/learning-store";
import { generateTasks, nextReview } from "../lib/scheduler";
import { assertPlanPassageEditable, removePlanPreservingHistory } from "../lib/plan-policy";
import { handle, limitInviteAttempts, pid, protect, uid } from "../lib/http";

const router: IRouter = Router();

router.get("/quran/chapters", handle(async (_req, res) => { res.json(GetChaptersResponse.parse(await getChapters())); }));
router.get("/quran/reciters", handle(async (_req, res) => {
  res.setHeader("Cache-Control", "public, max-age=21600");
  res.json(GetRecitersResponse.parse(await getReciters()));
}));
router.get("/quran/passage", handle(async (req, res) => {
  const input = GetPassageQueryParams.parse(req.query);
  res.setHeader("Cache-Control", "no-store");
  res.json(GetPassageResponse.parse(await getPassage(input.surah, input.from, input.to, input.reciterId)));
}));

router.get("/learning", protect, handle(async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(GetLearningResponse.parse(await getLearning(uid(req)))); }));
router.patch("/profile", protect, handle(async (req, res) => {
  let requestBody = req.body as unknown;
  if (requestBody && typeof requestBody === "object" && !Array.isArray(requestBody)) {
    const body = requestBody as Record<string, unknown>;
    if (Array.isArray(body.intervals)) {
      requestBody = { ...body, intervals: normalizeReviewIntervals(body.intervals) };
    }
  }
  const profile = validateProfile(UpdateProfileBody.parse(requestBody));
  await mutateLearner(uid(req), data => { data.profile = profile; });
  res.json(UpdateProfileResponse.parse(profile));
}));

router.post("/plans", protect, handle(async (req, res) => {
  const input = CreatePlanBody.parse(req.body);
  await validateRange(input.surah, input.startAyah, input.endAyah);
  const chapters = await getChapters();
  const plan = { ...input, name: input.name?.trim() || chapters.find(c => c.id === input.surah)!.name, id: randomUUID(), status: "active", completedAyahs: 0, tasks: generateTasks(input.startAyah, input.endAyah, input.dailyTarget, input.startDate, input.studyDays, input.targetDate) };
  await mutateLearner(uid(req), data => { data.plans.push(plan); });
  res.status(201).json(CreatePlanResponse.parse(plan));
}));
router.patch("/plans/:id", protect, handle(async (req, res) => {
  const input = UpdatePlanBody.parse(req.body);
  const passageFields = [input.surah, input.startAyah, input.endAyah];
  const hasPassageUpdate = passageFields.some(value => value !== undefined);
  if (hasPassageUpdate && passageFields.some(value => value === undefined)) {
    throw new Error("Choose a Surah and complete Ayah range together");
  }
  if (hasPassageUpdate) await validateRange(input.surah!, input.startAyah!, input.endAyah!);
  const result = await mutateLearner(uid(req), data => {
    const plan = findPlan(data, pid(req));
    const passageChanged = hasPassageUpdate && (
      input.surah !== plan.surah ||
      input.startAyah !== plan.startAyah ||
      input.endAyah !== plan.endAyah
    );
    if (passageChanged) {
      assertPlanPassageEditable(plan);
      plan.surah = input.surah!;
      plan.startAyah = input.startAyah!;
      plan.endAyah = input.endAyah!;
    }
    if (input.name !== undefined) { if (!input.name.trim()) throw new Error("Enter a plan name"); plan.name = input.name; }
    if (input.status) plan.status = input.status;
    if (passageChanged || input.dailyTarget !== undefined || input.studyDays !== undefined || input.startDate !== undefined || input.targetDate !== undefined) {
      const completed = plan.tasks.filter(t => t.completed);
      const pending = plan.tasks.find(t => !t.completed);
      const target = input.dailyTarget ?? plan.dailyTarget;
      const days = input.studyDays ?? plan.studyDays;
      const start = input.startDate ?? pending?.date ?? plan.startDate;
      const deadline = input.targetDate !== undefined ? input.targetDate : plan.targetDate;
      if (passageChanged) plan.tasks = generateTasks(plan.startAyah, plan.endAyah, target, start, days, deadline);
      else if (pending) plan.tasks = [...completed, ...generateTasks(pending.startAyah, plan.endAyah, target, start, days, deadline)];
      plan.dailyTarget = target;
      plan.studyDays = days;
      if (input.startDate !== undefined && !completed.length) plan.startDate = input.startDate;
      plan.targetDate = deadline ?? null;
    }
    return plan;
  });
  res.json(UpdatePlanResponse.parse(result));
}));
router.delete("/plans/:id", protect, handle(async (req, res) => {
  await mutateLearner(uid(req), data => {
    data.plans = removePlanPreservingHistory(data, pid(req)).plans;
  });
  res.sendStatus(204);
}));
router.post("/plans/:id/complete", protect, handle(async (req, res) => {
  const input = CompleteMemorisationBody.parse(req.body);
  const result = await mutateLearner(uid(req), data => {
    const plan = findPlan(data, pid(req));
    if (plan.status !== "active") throw new Error("Resume this plan before marking a passage");
    const task = plan.tasks.find(t => !t.completed);
    if (!task) throw new Error("All passages in this plan are already memorised");
    if (input.taskId !== task.id) throw Object.assign(new Error("This task has already changed; refresh your plan"), { status: 409 });
    task.completed = true;
    plan.completedAyahs += task.endAyah - task.startAyah + 1;
    data.records.push({ surah: plan.surah, startAyah: task.startAyah, endAyah: task.endAyah, date: new Date().toISOString() });
    const duplicate = data.revisions.some(r => r.surah === plan.surah && r.startAyah === task.startAyah && r.endAyah === task.endAyah);
    if (!duplicate) data.revisions.push({ id: randomUUID(), surah: plan.surah, startAyah: task.startAyah, endAyah: task.endAyah, dueAt: new Date().toISOString(), priority: "normal", cycle: 0, lastOutcome: "" });
    event(data, `Memorised ${plan.surah}:${task.startAyah}–${task.endAyah}`);
    return plan;
  });
  res.json(CompleteMemorisationResponse.parse(result));
}));
router.post("/revisions/:id/review", protect, handle(async (req, res) => {
  const input = ReviewRevisionBody.parse(req.body);
  const result = await mutateLearner(uid(req), data => {
    const revision = data.revisions.find(r => r.id === pid(req));
    if (!revision) throw Object.assign(new Error("Revision not found"), { status: 404 });
    if (input.expectedDueAt !== undefined && input.expectedDueAt !== revision.dueAt) throw Object.assign(new Error("This review has already changed. Refresh the revision queue."), { status: 409 });
    const review = { id: randomUUID(), surah: revision.surah, startAyah: revision.startAyah, endAyah: revision.endAyah, outcome: input.outcome, completedAt: new Date().toISOString() };
    data.reviews.unshift(review);
    if (input.note) data.reviewNotes[review.id] = input.note;
    Object.assign(revision, nextReview(input.outcome, revision.cycle, data.profile.intervals, data.profile.timezone));
    event(data, `Revised ${revision.surah}:${revision.startAyah}–${revision.endAyah} · ${input.outcome.replace("_", " ")}`);
    return revision;
  });
  res.json(ReviewRevisionResponse.parse(result));
}));

router.post("/circles", protect, handle(async (req, res) => {
  const input = CreateCircleBody.parse(req.body);
  if (!input.name.trim()) throw new Error("Enter a circle name");
  const userId = uid(req);
  const circle: StoredCircle = { ...input, id: randomUUID(), ownerId: userId, inviteCode: inviteCode(), inviteExpiresAt: inviteExpiry(), members: [{ userId, sharing: false }] };
  const result = await transact(userId, async client => {
    await client.query("INSERT INTO hc_circles(id,owner_id,invite_hash,data) VALUES($1,$2,$3,$4)", [circle.id, userId, hashInvite(circle.inviteCode), JSON.stringify(circle)]);
    return circleView(client, circle, userId);
  });
  res.status(201).json(CreateCircleResponse.parse(result));
}));
router.post("/circles/join", protect, handle(async (req, res) => {
  const userId = uid(req);
  limitInviteAttempts(userId);
  const { code } = JoinCircleBody.parse(req.body);
  const result = await transact(userId, async client => {
    const rows = await client.query("SELECT data FROM hc_circles WHERE invite_hash=$1 FOR UPDATE", [hashInvite(code)]);
    const circle: StoredCircle | undefined = rows.rows[0]?.data;
    if (!circle || Date.parse(circle.inviteExpiresAt) < Date.now()) throw new Error("This invitation is invalid or expired");
    if (!circle.members.some(m => m.userId === userId)) circle.members.push({ userId, sharing: false });
    await client.query("UPDATE hc_circles SET data=$2 WHERE id=$1", [circle.id, JSON.stringify(circle)]);
    return circleView(client, circle, userId);
  });
  res.json(JoinCircleResponse.parse(result));
}));
router.patch("/circles/:id", protect, handle(async (req, res) => {
  const input = UpdateCircleBody.parse(req.body);
  const userId = uid(req);
  const result = await transact(userId, async client => {
    const rows = await client.query("SELECT data FROM hc_circles WHERE id=$1 AND data->'members' @> $2::jsonb FOR UPDATE", [pid(req), JSON.stringify([{ userId }])]);
    const circle: StoredCircle | undefined = rows.rows[0]?.data;
    if (!circle) throw Object.assign(new Error("Circle not found"), { status: 404 });
    if ((input.goal !== undefined || input.weeklyTarget !== undefined || input.revokeInvite || input.removeMemberId) && circle.ownerId !== userId) throw Object.assign(new Error("Only the circle owner can manage this setting"), { status: 403 });
    if (input.shareProgress !== undefined) circle.members.find(m => m.userId === userId)!.sharing = input.shareProgress;
    if (input.goal !== undefined) circle.goal = input.goal;
    if (input.weeklyTarget !== undefined) circle.weeklyTarget = input.weeklyTarget;
    if (input.revokeInvite) { circle.inviteCode = inviteCode(); circle.inviteExpiresAt = inviteExpiry(); }
    if (input.removeMemberId) {
      if (input.removeMemberId === circle.ownerId) throw new Error("The circle owner cannot be removed");
      circle.members = circle.members.filter(m => m.userId !== input.removeMemberId);
    }
    await client.query("UPDATE hc_circles SET data=$2,invite_hash=$3 WHERE id=$1", [circle.id, JSON.stringify(circle), hashInvite(circle.inviteCode)]);
    return circleView(client, circle, userId);
  });
  res.json(UpdateCircleResponse.parse(result));
}));
router.post("/reports", protect, handle(async (req, res) => {
  const input = CreateReportBody.parse(req.body);
  await transact(uid(req), async client => { await client.query("INSERT INTO hc_reports(id,user_id,reference,message) VALUES($1,$2,$3,$4)", [randomUUID(), uid(req), input.reference, input.message]); });
  res.status(201).json({ status: "Report received for manual review" });
}));

export default router;
