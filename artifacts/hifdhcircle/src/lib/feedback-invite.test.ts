import { test } from "node:test";
import assert from "node:assert/strict";
import {
  buildFeedbackInviteUrl,
  buildOnboardingInviteUrl,
  getSafeFeedbackInviteReturn,
  parseFeedbackInviteCode,
} from "./feedback-invite.ts";

const origin = "https://hifdhcircle.example";
const code = "A1b2C3d4E5f6G7h8J9k0Lm";

test("feedback invitation links use the current origin and preserve artifact base paths", () => {
  assert.equal(
    buildFeedbackInviteUrl(code, origin, "/hifdhcircle/"),
    `https://hifdhcircle.example/hifdhcircle/feedback?invite=${code}`,
  );
  assert.equal(parseFeedbackInviteCode(`invite=${code}`), code);
  assert.equal(parseFeedbackInviteCode("invite=short"), null);
});

test("invitation return targets are restricted to same-origin feedback invitations", () => {
  const target = `https://hifdhcircle.example/feedback?invite=${code}`;
  assert.deepEqual(getSafeFeedbackInviteReturn(target, origin, "/"), {
    url: target,
    appPath: `/feedback?invite=${code}`,
  });
  assert.equal(getSafeFeedbackInviteReturn(`https://evil.example/feedback?invite=${code}`, origin, ""), null);
  assert.equal(getSafeFeedbackInviteReturn(`https://hifdhcircle.example/settings?invite=${code}`, origin, ""), null);
  assert.equal(getSafeFeedbackInviteReturn(`${target}&next=https://evil.example`, origin, ""), null);
});

test("new reviewers can finish onboarding and return to their invitation", () => {
  const target = `https://hifdhcircle.example/hifdhcircle/feedback?invite=${code}`;
  const onboarding = buildOnboardingInviteUrl(target, origin, "/hifdhcircle/");
  const parsed = new URL(onboarding);
  assert.equal(parsed.pathname, "/hifdhcircle/onboarding");
  assert.deepEqual(
    getSafeFeedbackInviteReturn(parsed.searchParams.get("returnTo"), origin, "/hifdhcircle/"),
    { url: target, appPath: `/feedback?invite=${code}` },
  );
});
