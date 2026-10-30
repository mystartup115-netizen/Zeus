import { z } from "zod";

// "?q=" (empty) is treated the same as not sending it.
const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : undefined));

export const productListQuerySchema = z.object({
  q: optionalText(100),
  category: optionalText(60),
  collection: optionalText(60),
  page: z.coerce.number().int().min(1).max(10_000).default(1),
  limit: z.coerce.number().int().min(1).max(50).default(12),
});

export type ProductListQuery = z.infer<typeof productListQuerySchema>;

// Product / collection IDs are slugs such as "legacy-jersey".
export const idParamSchema = z.object({
  id: z
    .string()
    .trim()
    .min(1)
    .max(100)
    .regex(/^[A-Za-z0-9_-]+$/, "ID may only contain letters, numbers, '-' and '_'"),
});
