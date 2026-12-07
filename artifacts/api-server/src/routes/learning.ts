import { Router, type Request, type Response, type NextFunction, type IRouter } from "express";
import { getAuth } from "@clerk/express";
import { randomUUID } from "node:crypto";
import {
  GetLearningResponse, UpdateProfileBody, UpdateProfileResponse, CreatePlanBody, CreatePlanResponse,
  UpdatePlanBody, UpdatePlanResponse, CompleteMemorisationBody, CompleteMemorisationResponse, ReviewRevisionBody, ReviewRevisionResponse,
  CreateCircleBody, CreateCircleResponse, JoinCircleBody, JoinCircleResponse, UpdateCircleBody, UpdateCircleResponse,
  GetChaptersResponse, GetPassageQueryParams, GetPassageResponse, CreateReportBody,
} from "@workspace/api-zod";
import { getChapters, getPassage, validateRange } from "../lib/quran";
import { aggregate, circleView, event, findPlan, getLearning, hashInvite, inviteCode, inviteExpiry, mutateLearner, transact, validateProfile, type StoredCircle } from "../lib/learning-store";
import { generateTasks, nextReview } from "../lib/scheduler";

const router: IRouter = Router();
const uid = (req: Request) => getAuth(req).userId!;
const pid = (req: Request) => String(req.params.id);
const attempts = new Map<string, { count: number; until: number }>();

function protect(req: Request, res: Response, next: NextFunction) {
  if (!getAuth(req).userId) { res.status(401).json({ error: "Please sign in to continue" }); return; }
  if (!["GET", "HEAD"].includes(req.method)) {
    const origin = req.get("origin");
    const host = req.get("x-forwarded-host") || req.get("host");
    if (origin && new URL(origin).host !== host) { res.status(403).json({ error: "Request origin not permitted" }); return; }
  }
  next();
}

const handle = (fn: (req: Request, res: Response) => Promise<void>) => async (req: Request, res: Response) => {
  try { await fn(req, res); }
  catch (err: any) {
    req.log.warn({ message: err.message }, "Learning request failed");
    const status = err.status || (err.name === "ZodError" ? 400 : /source|metadata|passage could not|unavailable|fetch failed|timeout/i.test(err.message) ? 503 : 400);
    res.status(status).json({ error: err.name === "ZodError" ? "Please check the entered fields" : err.message || "Request could not be completed" });
  }
};

router.get("/quran/chapters", handle(async (_req, res) => { res.json(GetChaptersResponse.parse(await getChapters())); }));
router.get("/quran/passage", handle(async (req, res) => {
  const input = GetPassageQueryParams.parse(req.query);
  res.setHeader("Cache-Control", "no-store");
  res.json(GetPassageResponse.parse(await getPassage(input.surah, input.from, input.to)));
}));

router.get("/learning", protect, handle(async (req, res) => { res.setHeader("Cache-Control", "no-store"); res.json(GetLearningResponse.parse(await getLearning(uid(req)))); }));
router.patch("/profile", protect, handle(async (req, res) => {
  const profile = UpdateProfileBody.parse(req.body);
  validateProfile(profile);
  await mutateLearner(uid(req), data => { data.profile = profile; });
  res.json(UpdateProfileResponse.parse(profile));
}));

router.post("/plans", protect, handle(async (req, res) => {
  const input = CreatePlanBody.parse(req.body);
  if (!input.name.trim()) throw new Error("Enter a plan name");
  await validateRange(input.surah, input.startAyah, input.endAyah);
  const plan = { ...input, id: randomUUID(), status: "active", completedAyahs: 0, tasks: generateTasks(input.startAyah, input.endAyah, input.dailyTarget, input.startDate, input.studyDays) };
  await mutateLearner(uid(req), data => { data.plans.push(plan); });
  res.status(201).json(CreatePlanResponse.parse(plan));
}));
router.patch("/plans/:id", protect, handle(async (req, res) => {
  const input = UpdatePlanBody.parse(req.body);
  const result = await mutateLearner(uid(req), data => {
    const plan = findPlan(data, pid(req));
    if (input.name !== undefined) { if (!input.name.trim()) throw new Error("Enter a plan name"); plan.name = input.name; }
    if (input.status) plan.status = input.status;
    if (input.dailyTarget) {
      const completed = plan.tasks.filter(t => t.completed);
      const pending = plan.tasks.find(t => !t.completed);
      if (pending) plan.tasks = [...completed, ...generateTasks(pending.startAyah, plan.endAyah, input.dailyTarget, pending.date, plan.studyDays)];
      plan.dailyTarget = input.dailyTarget;
    }
    return plan;
  });
  res.json(UpdatePlanResponse.parse(result));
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
  const entry = attempts.get(userId);
  if (entry && entry.until > Date.now() && entry.count >= 10) { res.status(429).json({ error: "Too many attempts. Try again in 15 minutes." }); return; }
  if (!entry || entry.until < Date.now()) attempts.set(userId, { count: 1, until: Date.now() + 900000 }); else entry.count++;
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
