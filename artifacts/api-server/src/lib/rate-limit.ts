import type { Request, RequestHandler } from "express";

export type RateLimitDecision = {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
};

type WindowEntry = { count: number; resetAt: number };

/**
 * Best-effort, process-local fixed-window limiter. Use a shared store before
 * relying on limits across multiple server instances.
 */
export class InMemoryWindowRateLimiter {
  private readonly entries = new Map<string, WindowEntry>();
  private requestsSinceCleanup = 0;
  private readonly maxKeys: number;
  readonly limit: number;
  readonly windowMs: number;

  constructor(
    limit: number,
    windowMs: number,
    maxKeys = 10_000,
  ) {
    if (!Number.isInteger(limit) || limit < 1) throw new Error("Rate limit must be a positive integer");
    if (!Number.isInteger(windowMs) || windowMs < 1) throw new Error("Rate-limit window must be a positive integer");
    this.limit = limit;
    this.windowMs = windowMs;
    this.maxKeys = maxKeys;
  }

  consume(key: string, now = Date.now()): RateLimitDecision {
    this.requestsSinceCleanup += 1;
    if (this.requestsSinceCleanup % 128 === 0) this.removeExpired(now);

    const current = this.entries.get(key);
    if (current && current.resetAt > now) {
      if (current.count >= this.limit) {
        return { allowed: false, limit: this.limit, remaining: 0, resetAt: current.resetAt };
      }
      current.count += 1;
      return {
        allowed: true,
        limit: this.limit,
        remaining: this.limit - current.count,
        resetAt: current.resetAt,
      };
    }

    if (this.entries.size >= this.maxKeys) {
      this.removeExpired(now);
      if (this.entries.size >= this.maxKeys) {
        return { allowed: false, limit: this.limit, remaining: 0, resetAt: now + this.windowMs };
      }
    }

    const entry = { count: 1, resetAt: now + this.windowMs };
    this.entries.set(key, entry);
    return {
      allowed: true,
      limit: this.limit,
      remaining: this.limit - 1,
      resetAt: entry.resetAt,
    };
  }

  private removeExpired(now: number) {
    for (const [key, entry] of this.entries) {
      if (entry.resetAt <= now) this.entries.delete(key);
    }
  }
}

export function createRateLimitMiddleware(
  limiter: InMemoryWindowRateLimiter,
  keyForRequest: (req: Request) => string,
): RequestHandler {
  return (req, res, next) => {
    const now = Date.now();
    const decision = limiter.consume(keyForRequest(req) || "unknown", now);
    const resetInSeconds = Math.max(0, Math.ceil((decision.resetAt - now) / 1000));

    res.setHeader("RateLimit-Limit", String(decision.limit));
    res.setHeader("RateLimit-Remaining", String(decision.remaining));
    res.setHeader("RateLimit-Reset", String(resetInSeconds));

    if (!decision.allowed) {
      res.setHeader("Retry-After", String(Math.max(1, resetInSeconds)));
      res.status(429).json({ error: "Too many requests. Please try again later." });
      return;
    }
    next();
  };
}
