import { z } from "zod";
import type { PrismaClient } from "../src/generated/prisma/client";

// Shapes of the frontend catalogue (src/types/index.ts). Extra fields are ignored.
const variantSchema = z.object({ size: z.string().min(1), stock: z.number().int().min(0) });

export const seedProductSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  category: z.string().min(1),
  collection: z.string().min(1),
  color: z.string(),
  price: z.number().int().min(0),
  image: z.string().min(1),
  images: z.array(z.string()),
  variants: z.array(variantSchema).min(1),
  rating: z.number().min(0).max(5),
  reviews: z.number().int().min(0),
  description: z.string(),
  material: z.string(),
});

export const seedCollectionSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1),
  segment: z.string(),
  tagline: z.string(),
  image: z.string().min(1),
});

export type SeedProduct = z.infer<typeof seedProductSchema>;
export type SeedCollection = z.infer<typeof seedCollectionSchema>;

export interface SeedOptions {
  /** Update descriptive fields (name, price, images...) of rows that already exist. Never touches stock. */
  sync?: boolean;
  /** Also reset stock of existing variants back to the catalogue numbers. */
  resetStock?: boolean;
}

export interface SeedSummary {
  collectionsCreated: number;
  collectionsUpdated: number;
  productsCreated: number;
  productsUpdated: number;
  productsSkipped: number;
  variantsCreated: number;
  variantsStockReset: number;
}

/**
 * Default strategy ("create-only"): rows that already exist are left exactly as they are,
 * so re-running the seed can never overwrite edited prices or real inventory.
 *   sync       -> existing rows get catalogue text/price/images; stock is still untouched.
 *   resetStock -> existing variants also get catalogue stock (explicit opt-in).
 * Variants/products/collections are never deleted.
 */
export async function seedCatalogue(
  prisma: PrismaClient,
  input: { products: unknown[]; collections: unknown[] },
  options: SeedOptions = {},
): Promise<SeedSummary> {
  const collections = z.array(seedCollectionSchema).parse(input.collections);
  const products = z.array(seedProductSchema).parse(input.products);

  const duplicate = (ids: string[]) => ids.find((id, i) => ids.indexOf(id) !== i);
  const dupProduct = duplicate(products.map((p) => p.id));
  if (dupProduct) throw new Error(`Duplicate product id in catalogue: ${dupProduct}`);
  const dupCollection = duplicate(collections.map((c) => c.id));
  if (dupCollection) throw new Error(`Duplicate collection id in catalogue: ${dupCollection}`);
  for (const p of products) {
    const sizes = p.variants.map((v) => v.size);
    const dupSize = duplicate(sizes);
    if (dupSize) throw new Error(`Product ${p.id} has duplicate size ${dupSize}`);
  }

  const summary: SeedSummary = {
    collectionsCreated: 0,
    collectionsUpdated: 0,
    productsCreated: 0,
    productsUpdated: 0,
    productsSkipped: 0,
    variantsCreated: 0,
    variantsStockReset: 0,
  };

  await prisma.$transaction(async (tx) => {
    for (const [i, c] of collections.entries()) {
      const data = { name: c.name, segment: c.segment, tagline: c.tagline, image: c.image, sortOrder: i };
      const existing = await tx.collection.findUnique({ where: { id: c.id }, select: { id: true } });
      if (!existing) {
        await tx.collection.create({ data: { id: c.id, ...data } });
        summary.collectionsCreated++;
      } else if (options.sync) {
        await tx.collection.update({ where: { id: c.id }, data });
        summary.collectionsUpdated++;
      }
    }

    const knownCollections = new Set((await tx.collection.findMany({ select: { id: true } })).map((c) => c.id));

    for (const [i, p] of products.entries()) {
      const productData = {
        name: p.name,
        category: p.category,
        // Real FK only when that collection exists; the key itself is always kept (e.g. "noir").
        collectionId: knownCollections.has(p.collection) ? p.collection : null,
        collectionKey: p.collection,
        color: p.color,
        price: p.price,
        image: p.image,
        images: p.images,
        description: p.description,
        material: p.material,
        rating: p.rating,
        reviews: p.reviews,
        sortOrder: i,
      };

      const existing = await tx.product.findUnique({ where: { id: p.id }, select: { id: true } });

      if (!existing) {
        await tx.product.create({
          data: {
            id: p.id,
            ...productData,
            variants: {
              create: p.variants.map((v, vi) => ({ size: v.size, stock: v.stock, sortOrder: vi })),
            },
          },
        });
        summary.productsCreated++;
        summary.variantsCreated += p.variants.length;
        continue;
      }

      if (!options.sync) {
        summary.productsSkipped++;
        continue;
      }

      await tx.product.update({ where: { id: p.id }, data: productData });
      summary.productsUpdated++;

      for (const [vi, v] of p.variants.entries()) {
        const existingVariant = await tx.productVariant.findUnique({
          where: { productId_size: { productId: p.id, size: v.size } },
          select: { id: true },
        });
        if (!existingVariant) {
          await tx.productVariant.create({ data: { productId: p.id, size: v.size, stock: v.stock, sortOrder: vi } });
          summary.variantsCreated++;
        } else if (options.resetStock) {
          await tx.productVariant.update({ where: { id: existingVariant.id }, data: { stock: v.stock, sortOrder: vi } });
          summary.variantsStockReset++;
        } else {
          await tx.productVariant.update({ where: { id: existingVariant.id }, data: { sortOrder: vi } });
        }
      }
    }
  });

  return summary;
}
