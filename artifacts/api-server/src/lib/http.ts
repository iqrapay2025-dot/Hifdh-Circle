import { getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware";

export const uid = (req: Request) => getAuth(req).userId!;
export const pid = (req: Request) => String(req.params.id);

export function protect(req: Request, res: Response, next: NextFunction) {
  if (!getAuth(req).userId) { res.status(401).json({ error: "Please sign in to continue" }); return; }
  res.setHeader("Cache-Control", "no-store");
  if (!["GET", "HEAD"].includes(req.method)) {
    const origin = req.get("origin");
    const host = getClerkProxyHost(req);
    try {
      if (origin && new URL(origin).host !== host) { res.status(403).json({ error: "Request origin not permitted" }); return; }
    } catch {
      res.status(403).json({ error: "Request origin not permitted" }); return;
    }
  }
  next();
}

export const handle = (fn: (req: Request, res: Response) => Promise<void>) => async (req: Request, res: Response) => {
  try { await fn(req, res); }
  catch (err: any) {
    req.log.warn({ message: err.message }, "Learning request failed");
    const status = err.status || (err.name === "ZodError" ? 400 : /source|metadata|passage could not|unavailable|fetch failed|timeout/i.test(err.message) ? 503 : 400);
    res.status(status).json({ error: err.name === "ZodError" ? "Please check the entered fields" : err.message || "Request could not be completed" });
  }
};

const attempts = new Map<string, { count: number; until: number }>();
export function limitInviteAttempts(userId: string) {
  const now = Date.now();
  for (const [key, value] of attempts) if (value.until <= now) attempts.delete(key);
  const entry = attempts.get(userId);
  if (entry && entry.count >= 10) throw Object.assign(new Error("Too many attempts. Try again in 15 minutes."), { status: 429 });
  if (entry) entry.count++;
  else attempts.set(userId, { count: 1, until: now + 900000 });
}
