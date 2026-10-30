import type { RequestHandler, Response } from "express";
import { clearSessionCookie, readSessionCookie } from "../utils/cookies";
import { AppError } from "../utils/AppError";
import { getAuthContext, type AuthContext } from "../services/auth.service";

/** Authenticates from the HttpOnly session cookie only. Nothing the client sends in the body is trusted. */
export const requireAuth: RequestHandler = async (req, res, next) => {
  const token = readSessionCookie(req.headers.cookie);
  const auth = token ? await getAuthContext(token) : null;
  if (!auth) {
    if (token) clearSessionCookie(res); // stale/invalid cookie: tell the browser to drop it
    throw AppError.unauthorized();
  }
  res.locals.auth = auth;
  next();
};

export const getAuth = (res: Response): AuthContext => res.locals.auth as AuthContext;
