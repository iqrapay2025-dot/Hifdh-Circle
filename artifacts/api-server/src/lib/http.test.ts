import assert from "node:assert/strict";
import test from "node:test";
import { isAllowedMutationOrigin } from "./origin-policy.ts";

test("mutation origin guard accepts the exact Vercel frontend origin through the API proxy", () => {
  assert.equal(isAllowedMutationOrigin("https://hifdh-circle.vercel.app", "hifdh-circle.replit.app"), true);
});

test("mutation origin guard accepts same-host requests and rejects other origins", () => {
  assert.equal(isAllowedMutationOrigin("https://hifdh-circle.replit.app", "hifdh-circle.replit.app"), true);
  assert.equal(isAllowedMutationOrigin("https://attacker.example", "hifdh-circle.replit.app"), false);
  assert.equal(isAllowedMutationOrigin("not-a-valid-origin", "hifdh-circle.replit.app"), false);
});

test("mutation origin guard preserves requests without an Origin header", () => {
  assert.equal(isAllowedMutationOrigin(undefined, "hifdh-circle.replit.app"), true);
});
