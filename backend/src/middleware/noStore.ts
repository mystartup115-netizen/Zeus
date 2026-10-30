import type { RequestHandler } from "express";

/** Auth responses are personal: never let browsers or proxies cache them. */
export const noStore: RequestHandler = (_req, res, next) => {
  res.set("Cache-Control", "no-store");
  next();
};
