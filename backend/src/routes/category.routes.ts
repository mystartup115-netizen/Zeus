import { Router } from "express";
import { listCategories } from "../controllers/product.controller";

export const categoryRouter = Router();

categoryRouter.get("/", listCategories);
