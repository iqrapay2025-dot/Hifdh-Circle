import { test } from "node:test";
import assert from "node:assert/strict";
import { isAdminUser } from "./admin-auth.ts";

test("admin access fails closed when no account IDs are configured", () => {
  assert.equal(isAdminUser("user_123", ""), false);
  assert.equal(isAdminUser(null, "user_123"), false);
});

test("admin allowlist matches exact Clerk IDs and trims configuration spacing", () => {
  assert.equal(isAdminUser("user_123", " user_123 , user_456 "), true);
  assert.equal(isAdminUser("user_12", "user_123"), false);
  assert.equal(isAdminUser("USER_123", "user_123"), false);
});
