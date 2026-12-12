import assert from "node:assert/strict";
import test from "node:test";
import type { Request, Response } from "express";
import { createRateLimitMiddleware, InMemoryWindowRateLimiter } from "./rate-limit.ts";

test("rate limiter allows the configured count and blocks the next request", () => {
  const limiter = new InMemoryWindowRateLimiter(2, 60_000);

  assert.deepEqual(limiter.consume("learner", 1_000), {
    allowed: true,
    limit: 2,
    remaining: 1,
    resetAt: 61_000,
  });
  assert.equal(limiter.consume("learner", 1_001).allowed, true);
  assert.deepEqual(limiter.consume("learner", 1_002), {
    allowed: false,
    limit: 2,
    remaining: 0,
    resetAt: 61_000,
  });
});

test("rate limiter isolates keys and opens a new window after expiry", () => {
  const limiter = new InMemoryWindowRateLimiter(1, 60_000);

  assert.equal(limiter.consume("ip-a", 10_000).allowed, true);
  assert.equal(limiter.consume("ip-b", 10_000).allowed, true);
  assert.equal(limiter.consume("ip-a", 70_000).allowed, true);
});

test("rate-limit middleware returns 429 with retry headers and does not continue", () => {
  const limiter = new InMemoryWindowRateLimiter(1, 60_000);
  limiter.consume("client", Date.now());

  const headers = new Map<string, string>();
  let statusCode = 200;
  let body: unknown;
  let continued = false;
  const response = {
    setHeader: (key: string, value: string) => { headers.set(key, value); },
    status: (status: number) => {
      statusCode = status;
      return response;
    },
    json: (value: unknown) => { body = value; return response; },
  } as unknown as Response;
  const request = { ip: "client" } as Request;

  createRateLimitMiddleware(limiter, (req) => req.ip || "unknown")(
    request,
    response,
    () => { continued = true; },
  );

  assert.equal(statusCode, 429);
  assert.equal(continued, false);
  assert.match(headers.get("Retry-After") ?? "", /^\d+$/);
  assert.ok(Number(headers.get("Retry-After")) >= 1);
  assert.ok(Number(headers.get("Retry-After")) <= 60);
  assert.deepEqual(body, { error: "Too many requests. Please try again later." });
});
