import assert from "node:assert/strict";
import test from "node:test";
import { GetNotificationsResponse, MarkNotificationReadResponse } from "../../../../lib/api-zod/src/generated/api.ts";
import { getClerkProxyHost } from "../middlewares/clerkProxyMiddleware.ts";
import {
  defaultNotificationActorName,
  markNotificationReadSql,
  notificationView,
  visibleNotificationFilter,
} from "./notifications.ts";

test("notification filter and mark-read SQL support all five kinds with proper table alias", () => {
  for (const kind of [
    "weekly_review_published",
    "teacher_feedback_added",
    "learner_note_added",
    "learner_recording_uploaded",
    "review_session_proposed",
  ]) {
    assert.ok(visibleNotificationFilter.includes(`'${kind}'`), `missing ${kind} in visibleNotificationFilter`);
  }

  assert.match(markNotificationReadSql, /^UPDATE hc_notifications AS n\b/);
  assert.match(markNotificationReadSql, /WHERE n\.id=\$1 AND n\.recipient_id=\$2/);
});

test("notification views validate against Zod response schemas and provide accurate actor defaults", () => {
  assert.equal(defaultNotificationActorName("weekly_review_published"), "Your assessor");
  assert.equal(defaultNotificationActorName("teacher_feedback_added"), "Your assessor");
  assert.equal(defaultNotificationActorName("review_session_proposed"), "Your review partner");
  assert.equal(defaultNotificationActorName("learner_note_added"), "Your learner");
  assert.equal(defaultNotificationActorName("learner_recording_uploaded"), "Your learner");

  const items = [
    notificationView({
      id: "n-1",
      kind: "teacher_feedback_added",
      target_type: "feedback_share",
      target_id: "share-1",
      actor_name: "",
      created_at: "2026-12-11T10:00:00.000Z",
      read_at: null,
    }),
    notificationView({
      id: "n-2",
      kind: "weekly_review_published",
      target_type: "weekly_review",
      target_id: "review-1",
      actor_name: "Ustadh Ahmad",
      created_at: "2026-12-11T09:00:00.000Z",
      read_at: "2026-12-11T09:05:00.000Z",
    }),
    notificationView({
      id: "n-3",
      kind: "review_session_proposed",
      target_type: "review_session",
      target_id: "session-1",
      actor_name: null,
      created_at: "2026-12-11T08:00:00.000Z",
      read_at: null,
    }),
  ];

  const parsedList = GetNotificationsResponse.parse({ items, unreadCount: 2 });
  assert.equal(parsedList.items[0].actorName, "Your assessor");
  assert.equal(parsedList.items[1].actorName, "Ustadh Ahmad");
  assert.equal(parsedList.items[2].actorName, "Your review partner");

  const parsedSingle = MarkNotificationReadResponse.parse(items[0]);
  assert.equal(parsedSingle.kind, "teacher_feedback_added");
  assert.equal(parsedSingle.targetType, "feedback_share");
});

test("getClerkProxyHost extracts the leftmost forwarded host for multi-hop proxies", () => {
  assert.equal(
    getClerkProxyHost({ headers: { "x-forwarded-host": "hifdhcircle.com, proxy.replit.app", host: "localhost:8080" } }),
    "hifdhcircle.com",
  );
  assert.equal(
    getClerkProxyHost({ headers: { "x-forwarded-host": ["app.example.com", "internal"], host: "localhost:8080" } }),
    "app.example.com",
  );
  assert.equal(
    getClerkProxyHost({ headers: { host: "localhost:8080" } }),
    "localhost:8080",
  );
});
