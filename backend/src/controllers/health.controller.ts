import type { RequestHandler } from "express";
import { getHealthStatus } from "../services/health.service";

export const healthCheck: RequestHandler = (_req, res) => {
  res.json(getHealthStatus());
};
