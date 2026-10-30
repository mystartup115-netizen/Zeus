import { Router } from "express";
import { getCollection, listCollections } from "../controllers/collection.controller";

export const collectionRouter = Router();

collectionRouter.get("/", listCollections);
collectionRouter.get("/:id", getCollection);
