import rateLimit, { ipKeyGenerator } from "express-rate-limit";
import type { Request } from "express";

// In-memory counters: correct for one server process. With several instances behind a load balancer,
// switch to a shared store (e.g. Redis) so the limits apply across all of them.
const limited = (message: string) => ({
  success: false,
  error: { code: "RATE_LIMITED", message },
});

const common = { standardHeaders: "draft-7", legacyHeaders: false } as const;

/** Account creation: 10 attempts per hour per IP. */
export const registerLimiter = rateLimit({
  ...common,
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: limited("Too many registration attempts, please try again later"),
});

/** Failed logins from one IP (any email): 20 per 15 minutes. Successful logins don't count. */
export const loginIpLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 20,
  skipSuccessfulRequests: true,
  message: limited("Too many login attempts, please try again later"),
});

/** Failed logins for one email from one IP: 5 per 15 minutes (keeps a stranger from locking you out from elsewhere). */
export const loginAccountLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 5,
  skipSuccessfulRequests: true,
  keyGenerator: (req: Request) => {
    const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
    return `${ipKeyGenerator(req.ip ?? "")}|${email}`;
  },
  message: limited("Too many login attempts, please try again later"),
});

/** Wrong "current password" guesses on change-password: 10 per 15 minutes per IP. */
export const changePasswordLimiter = rateLimit({
  ...common,
  windowMs: 15 * 60 * 1000,
  limit: 10,
  skipSuccessfulRequests: true,
  message: limited("Too many attempts, please try again later"),
});
