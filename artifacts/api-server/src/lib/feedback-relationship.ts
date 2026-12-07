import { createHash } from "node:crypto";

export function feedbackRelationshipKey(ownerId: string, reviewerId: string) {
  return createHash("sha256").update(`${ownerId}:${reviewerId}`).digest("base64url").slice(0, 22);
}
