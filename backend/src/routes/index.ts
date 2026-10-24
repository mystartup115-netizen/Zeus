import { Router } from "express";
import { healthRouter } from "./health.routes";

export const apiRouter = Router();

apiRouter.use("/health", healthRouter);

// Later phases plug in here:
// apiRouter.use("/products", productRouter);
// apiRouter.use("/auth", authRouter);
