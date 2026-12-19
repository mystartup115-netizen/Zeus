import type { RequestHandler } from "express";
import { getHealthStatus } from "../services/health.service";
import { prisma } from "../config/database";

export const healthCheck: RequestHandler = (_req, res) => {
  res.json(getHealthStatus());
};

export const healthDbCheck: RequestHandler = async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    res.json({ status: "ok", db: "up" });
  } catch {
    res.status(503).json({ status: "error", db: "down" });
  }
};
