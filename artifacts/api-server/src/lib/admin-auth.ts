import { getAuth } from "@clerk/express";
import type { NextFunction, Request, Response } from "express";

export function isAdminUser(
  userId: string | null | undefined,
  configuredIds = process.env.ADMIN_USER_IDS ?? "",
): boolean {
  if (!userId) return false;
  return configuredIds.split(",").some(id => id.trim() === userId);
}

export function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const userId = getAuth(req).userId;
  if (!userId) {
    res.status(401).json({ error: "Please sign in to continue" });
    return;
  }
  if (!isAdminUser(userId)) {
    res.status(403).json({ error: "You do not have access to report review" });
    return;
  }
  next();
}
