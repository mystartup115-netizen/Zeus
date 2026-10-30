import { Router } from "express";
import { healthRouter } from "./health.routes";
import { productRouter } from "./product.routes";
import { collectionRouter } from "./collection.routes";
import { categoryRouter } from "./category.routes";
import { authRouter } from "./auth.routes";
import { requireTrustedOrigin } from "../middleware/trustedOrigin";

export const apiRouter = Router();

// CSRF guard for every state-changing request under /api/v1 (GET/HEAD/OPTIONS pass through).
apiRouter.use(requireTrustedOrigin);

apiRouter.use("/health", healthRouter);
apiRouter.use("/products", productRouter);
apiRouter.use("/collections", collectionRouter);
apiRouter.use("/categories", categoryRouter);
apiRouter.use("/auth", authRouter);

// Later phases plug in here.
