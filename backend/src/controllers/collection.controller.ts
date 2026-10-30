import type { RequestHandler } from "express";
import { idParamSchema } from "../validation/catalogue.validation";
import * as collectionService from "../services/collection.service";

export const listCollections: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: { items: await collectionService.listCollections() } });
};

export const getCollection: RequestHandler = async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  res.json({ success: true, data: await collectionService.getCollectionById(id) });
};
