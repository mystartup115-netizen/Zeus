import type { RequestHandler } from "express";
import { idParamSchema, productListQuerySchema } from "../validation/catalogue.validation";
import * as productService from "../services/product.service";

export const listProducts: RequestHandler = async (req, res) => {
  const query = productListQuerySchema.parse(req.query);
  res.json({ success: true, data: await productService.listProducts(query) });
};

export const getProduct: RequestHandler = async (req, res) => {
  const { id } = idParamSchema.parse(req.params);
  res.json({ success: true, data: await productService.getProductById(id) });
};

export const listCategories: RequestHandler = async (_req, res) => {
  res.json({ success: true, data: { items: await productService.listCategories() } });
};
