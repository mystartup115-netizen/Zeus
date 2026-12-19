import { Router } from "express";
import { healthCheck, healthDbCheck } from "../controllers/health.controller";

export const healthRouter = Router();

healthRouter.get("/", healthCheck);
healthRouter.get("/db", healthDbCheck);
