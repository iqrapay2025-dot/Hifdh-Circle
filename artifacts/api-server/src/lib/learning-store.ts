import { pool } from "@workspace/db";
import type { Learning, Circle, Review, Plan, ProfileInput } from "@workspace/api-zod";
import { createHash, randomBytes, randomUUID } from "node:crypto";
import { addDays, localDate } from "./scheduler";

export type Learner = Omit<Learning, "circles"> & { records: { surah: number; startAyah: number; endAyah: number; date: string }[]; reviewNotes: Record<string, string> };
export type StoredCircle = Omit<Circle, "owner" | "shareProgress" | "members"> & { ownerId: string; members: { userId: string; sharing: boolean }[] };
type Client = { query: (text: string, values?: any[]) => Promise<{ rows: any[] }> };

export const hashInvite = (code: string) => createHash("sha256").update(code.trim().toUpperCase()).digest("hex");
export const inviteCode = () => randomBytes(8).toString("hex").toUpperCase();
export const inviteExpiry = () => new Date(Date.now() + 7 * 86400000).toISOString();

export const emptyLearner = (): Learner => ({
  profile: { displayName: "Learner", timezone: "Africa/Lagos", studyDays: [0, 1, 2, 3, 4, 5, 6], intervals: [0, 1, 3, 7, 14, 30] },
  plans: [], revisions: [], reviews: [], activity: [], memorisedAyahs: 0, streak: 0, records: [], reviewNotes: {},
});

export async function transact<T>(userId: string, action: (client: Client) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query("SELECT set_config('app.user_id', $1, true)", [userId]);
    const result = await action(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally { client.release(); }
}

export async function loadLearner(client: Client, userId: string): Promise<Learner> {
  await client.query("INSERT INTO hc_learners(user_id,data) VALUES($1,$2) ON CONFLICT(user_id) DO NOTHING", [userId, JSON.stringify(emptyLearner())]);
  const result = await client.query("SELECT data FROM hc_learners WHERE user_id=$1 FOR UPDATE", [userId]);
  return result.rows[0].data;
}

export function event(data: Learner, title: string) {
  data.activity.unshift({ id: randomUUID(), title, date: new Date().toISOString() });
}

export function aggregate(data: Learner) {
  const keys = new Set<string>();
  for (const record of data.records) for (let a = record.startAyah; a <= record.endAyah; a++) keys.add(`${record.surah}:${a}`);
  data.memorisedAyahs = keys.size;
  const days = new Set(data.activity.map(a => localDate(new Date(a.date), data.profile.timezone)));
  let day = localDate(new Date(), data.profile.timezone);
  if (!days.has(day)) day = addDays(day, -1);
  let streak = 0;
  while (days.has(day)) { streak++; day = addDays(day, -1); }
  data.streak = streak;
}

export async function saveLearner(client: Client, userId: string, data: Learner) {
  aggregate(data);
  await client.query("UPDATE hc_learners SET data=$2, updated_at=now() WHERE user_id=$1", [userId, JSON.stringify(data)]);
}

export async function mutateLearner<T>(userId: string, action: (data: Learner) => T | Promise<T>): Promise<T> {
  return transact(userId, async client => {
    const data = await loadLearner(client, userId);
    const result = await action(data);
    await saveLearner(client, userId, data);
    return result;
  });
}

export async function circleView(client: Client, data: StoredCircle, userId: string): Promise<Circle> {
  const profiles = await client.query("SELECT user_id, data FROM hc_learners WHERE user_id = ANY($1::text[])", [data.members.map(m => m.userId)]);
  const weekAgo = Date.now() - 7 * 86400000;
  return {
    id: data.id, name: data.name, description: data.description, goal: data.goal, weeklyTarget: data.weeklyTarget,
    owner: data.ownerId === userId,
    inviteCode: data.ownerId === userId ? data.inviteCode : "",
    inviteExpiresAt: data.inviteExpiresAt,
    shareProgress: data.members.find(m => m.userId === userId)?.sharing ?? false,
    members: data.members.map(member => {
      const learner: Learner | undefined = profiles.rows.find(p => p.user_id === member.userId)?.data;
      return {
        id: member.userId,
        displayName: learner?.profile.displayName || "Learner",
        role: member.userId === data.ownerId ? "owner" : "member",
        sharing: member.sharing,
        memorisedAyahs: member.sharing ? learner?.memorisedAyahs || 0 : 0,
        reviewsThisWeek: member.sharing ? learner?.reviews.filter((r: Review) => Date.parse(r.completedAt) >= weekAgo).length || 0 : 0,
      };
    }),
  };
}

export async function getLearning(userId: string): Promise<Learning> {
  return transact(userId, async client => {
    const data = await loadLearner(client, userId);
    aggregate(data);
    const rows = await client.query("SELECT data FROM hc_circles WHERE data->'members' @> $1::jsonb", [JSON.stringify([{ userId }])]);
    const circles = await Promise.all(rows.rows.map(row => circleView(client, row.data, userId)));
    const { records: _records, reviewNotes: _notes, ...publicData } = data;
    return { ...publicData, reviews: data.reviews.map(review => ({ ...review, note: data.reviewNotes[review.id] ?? "" })), circles };
  });
}

export function findPlan(data: Learner, id: string): Plan {
  const plan = data.plans.find(p => p.id === id);
  if (!plan) throw Object.assign(new Error("Plan not found"), { status: 404 });
  return plan;
}

export function validateProfile(profile: ProfileInput) {
  try { new Intl.DateTimeFormat("en", { timeZone: profile.timezone }).format(); }
  catch { throw new Error("Choose a valid timezone"); }
  if (!profile.displayName.trim()) throw new Error("Enter a display name");
  if (profile.intervals[0] !== 0 || profile.intervals.some((n, i) => i > 0 && n <= profile.intervals[i - 1]!)) throw new Error("Review intervals must begin at 0 and increase, for example 0, 1, 3, 7, 14, 30");
}
