import type { RequestHandler } from "express";
import { env } from "../config/env";
import { readSessionCookie } from "../utils/cookies";
import { AppError } from "../utils/AppError";

const SAFE_METHODS = new Set(["GET", "HEAD", "OPTIONS"]);

const blocked = () => new AppError(403, "Request origin is not allowed", "ORIGIN_NOT_ALLOWED");

/**
 * CSRF defence for cookie-authenticated, state-changing requests (POST/PATCH/PUT/DELETE):
 * - If the browser sent Origin (or, failing that, Referer), it must be one of CORS_ORIGINS.
 * - If neither header exists the caller is not a browser page (curl, server-to-server). That is
 *   fine UNLESS it carries our session cookie, which only a browser should ever do: then reject.
 * Combined with SameSite cookies and JSON-only bodies, a third-party site cannot act as the customer.
 */
export const requireTrustedOrigin: RequestHandler = (req, _res, next) => {
  if (SAFE_METHODS.has(req.method)) return next();

  const origin = req.get("origin");
  if (origin !== undefined) return env.corsOrigins.includes(origin) ? next() : next(blocked());

  const referer = req.get("referer");
  if (referer) {
    try {
      return env.corsOrigins.includes(new URL(referer).origin) ? next() : next(blocked());
    } catch {
      return next(blocked());
    }
  }

  return readSessionCookie(req.headers.cookie) ? next(blocked()) : next();
};
