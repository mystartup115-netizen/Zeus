import type { Response } from "express";
import { env } from "../config/env";

const { name, sameSite, secure } = env.session.cookie;

/** Minimal Cookie header reader (avoids an extra dependency). */
export function readCookie(header: string | undefined, cookieName: string): string | undefined {
  if (!header) return undefined;
  for (const part of header.split(";")) {
    const i = part.indexOf("=");
    if (i < 0 || part.slice(0, i).trim() !== cookieName) continue;
    let value = part.slice(i + 1).trim();
    if (value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1);
    try {
      return decodeURIComponent(value);
    } catch {
      return value;
    }
  }
  return undefined;
}

export const readSessionCookie = (cookieHeader: string | undefined) => readCookie(cookieHeader, name);

const baseOptions = { httpOnly: true, secure, sameSite, path: "/" } as const;

export function setSessionCookie(res: Response, token: string): void {
  res.cookie(name, token, { ...baseOptions, maxAge: env.session.ttlMs });
}

export function clearSessionCookie(res: Response): void {
  res.clearCookie(name, baseOptions);
}
