import { createHash, randomBytes } from "node:crypto";

// 256 random bits, URL-safe (43 chars). Only the SHA-256 of this value is stored in the database.
export function generateSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

export function hashSessionToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export const isWellFormedSessionToken = (token: string): boolean => /^[A-Za-z0-9_-]{43}$/.test(token);
