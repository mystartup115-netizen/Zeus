import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { TEST_DB_URL, useTestDatabase } from "./helpers";
import { fixtureCollections, fixtureProducts } from "../fixtures/catalogue";

// Runs only when TEST_DATABASE_URL points at a migrated PostgreSQL test database.
describe.skipIf(!TEST_DB_URL)("catalogue API against real PostgreSQL", () => {
  let app: import("express").Express;
  let prisma: typeof import("../../src/config/database.js").prisma;
  let seedCatalogue: typeof import("../../prisma/seedCatalogue.js").seedCatalogue;
  const data = { products: fixtureProducts, collections: fixtureCollections };

  beforeAll(async () => {
    useTestDatabase();
    ({ prisma } = await import("../../src/config/database.js"));
    ({ seedCatalogue } = await import("../../prisma/seedCatalogue.js"));
    app = (await import("../../src/app.js")).createApp();
    await prisma.productVariant.deleteMany();
    await prisma.product.deleteMany();
    await prisma.collection.deleteMany();
    await seedCatalogue(prisma, data);
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  const get = (url: string) => request(app).get(url);

  it("fetches all products in frontend shape, in catalogue order", async () => {
    const res = await get("/api/v1/products");
    expect(res.status).toBe(200);
    expect(res.body.data.items.map((p: { id: string }) => p.id)).toEqual(fixtureProducts.map((p) => p.id));
    expect(res.body.data.items[0]).toEqual(fixtureProducts[0]); // exact match with frontend data
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 12, total: 6, totalPages: 1 });
  });

  it("preserves every product exactly (ids, prices, images, sizes, stock, ratings)", async () => {
    const res = await get("/api/v1/products?limit=50");
    expect(res.body.data.items).toEqual(fixtureProducts);
  });

  it("fetches one product by id", async () => {
    const res = await get("/api/v1/products/velocity-pro");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual(fixtureProducts[1]);
  });

  it("returns 404 for a nonexistent product", async () => {
    const res = await get("/api/v1/products/nope");
    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe("NOT_FOUND");
  });

  it("searches by name, category and colour, case-insensitively", async () => {
    const byName = await get("/api/v1/products?q=JERSEY");
    expect(byName.body.data.items.map((p: { id: string }) => p.id)).toEqual(["legacy-jersey"]);
    const byCategory = await get("/api/v1/products?q=footwear");
    expect(byCategory.body.data.items.map((p: { id: string }) => p.id)).toEqual(["velocity-pro"]);
    const byColour = await get("/api/v1/products?q=olive");
    expect(byColour.body.data.items.map((p: { id: string }) => p.id)).toEqual(["urban-jacket"]);
    const multi = await get("/api/v1/products?q=black%20sunglasses");
    expect(multi.body.data.items.map((p: { id: string }) => p.id)).toEqual(["frame-01"]);
  });

  it("treats % and _ in search literally", async () => {
    const res = await get("/api/v1/products?q=%25");
    expect(res.body.data.items).toHaveLength(0);
    const res2 = await get("/api/v1/products?q=_");
    expect(res2.body.data.items).toHaveLength(0);
  });

  it("filters by category and by collection, and combines filters", async () => {
    const cat = await get("/api/v1/products?category=accessories");
    expect(cat.body.data.items.map((p: { id: string }) => p.id)).toEqual(["frame-01", "classic-cap"]);
    const col = await get("/api/v1/products?collection=urban");
    expect(col.body.data.items.map((p: { id: string }) => p.id)).toEqual(["urban-jacket", "frame-01"]);
    const both = await get("/api/v1/products?collection=urban&category=Accessories");
    expect(both.body.data.items.map((p: { id: string }) => p.id)).toEqual(["frame-01"]);
  });

  it("keeps noir-01 reachable even though 'noir' is not a public collection", async () => {
    const res = await get("/api/v1/products?collection=noir");
    expect(res.body.data.items.map((p: { id: string }) => p.id)).toEqual(["noir-01"]);
    expect(res.body.data.items[0].collection).toBe("noir");
    const row = await prisma.product.findUniqueOrThrow({ where: { id: "noir-01" } });
    expect(row.collectionId).toBeNull();
    expect(row.collectionKey).toBe("noir");
  });

  it("paginates without overlap and reports totals", async () => {
    const p1 = await get("/api/v1/products?limit=4&page=1");
    const p2 = await get("/api/v1/products?limit=4&page=2");
    const p3 = await get("/api/v1/products?limit=4&page=3");
    expect(p1.body.data.pagination).toEqual({ page: 1, limit: 4, total: 6, totalPages: 2 });
    const ids = [...p1.body.data.items, ...p2.body.data.items].map((p: { id: string }) => p.id);
    expect(ids).toEqual(fixtureProducts.map((p) => p.id));
    expect(p3.status).toBe(200);
    expect(p3.body.data.items).toEqual([]);
  });

  it("rejects invalid pagination parameters", async () => {
    for (const qs of ["page=0", "limit=0", "limit=999", "page=x"]) {
      const res = await get(`/api/v1/products?${qs}`);
      expect(res.status, qs).toBe(400);
    }
  });

  it("lists only the real collections, in order, with frontend fields", async () => {
    const res = await get("/api/v1/collections");
    expect(res.body.data.items).toEqual(fixtureCollections);
    expect(res.body.data.items.map((c: { id: string }) => c.id)).not.toContain("noir");
  });

  it("returns collection details with products, and 404 for noir", async () => {
    const res = await get("/api/v1/collections/legacy");
    expect(res.status).toBe(200);
    expect(res.body.data.products.map((p: { id: string }) => p.id)).toEqual(["legacy-jersey", "classic-cap"]);
    expect((await get("/api/v1/collections/noir")).status).toBe(404);
  });

  it("lists categories with counts", async () => {
    const res = await get("/api/v1/categories");
    expect(res.body.data.items).toEqual([
      { name: "Accessories", productCount: 2 },
      { name: "Footwear", productCount: 1 },
      { name: "Fragrance", productCount: 1 },
      { name: "Jackets", productCount: 1 },
      { name: "Jerseys", productCount: 1 },
    ]);
  });

  it("hides non-ACTIVE products from the public API", async () => {
    await prisma.product.update({ where: { id: "classic-cap" }, data: { status: "DRAFT" } });
    try {
      expect((await get("/api/v1/products/classic-cap")).status).toBe(404);
      expect((await get("/api/v1/products?limit=50")).body.data.pagination.total).toBe(5);
    } finally {
      await prisma.product.update({ where: { id: "classic-cap" }, data: { status: "ACTIVE" } });
    }
  });

  describe("database constraints", () => {
    it("rejects negative stock", async () => {
      await expect(
        prisma.productVariant.updateMany({ where: { productId: "legacy-jersey", size: "S" }, data: { stock: -1 } }),
      ).rejects.toThrow();
    });

    it("rejects duplicate sizes within a product", async () => {
      await expect(prisma.productVariant.create({ data: { productId: "legacy-jersey", size: "S", stock: 1 } })).rejects.toThrow();
    });
  });

  describe("seeding", () => {
    const counts = async () => ({
      collections: await prisma.collection.count(),
      products: await prisma.product.count(),
      variants: await prisma.productVariant.count(),
    });

    it("is idempotent: running twice creates no duplicates", async () => {
      const before = await counts();
      const summary = await seedCatalogue(prisma, data);
      expect(await counts()).toEqual(before);
      expect(before).toEqual({ collections: 3, products: 6, variants: 13 });
      expect(summary).toMatchObject({ productsCreated: 0, productsSkipped: 6, variantsCreated: 0 });
    });

    it("never overwrites live stock or edited prices by default", async () => {
      await prisma.productVariant.updateMany({ where: { productId: "legacy-jersey", size: "S" }, data: { stock: 99 } });
      await prisma.product.update({ where: { id: "legacy-jersey" }, data: { price: 3333 } });
      await seedCatalogue(prisma, data);
      const v = await prisma.productVariant.findUniqueOrThrow({ where: { productId_size: { productId: "legacy-jersey", size: "S" } } });
      const p = await prisma.product.findUniqueOrThrow({ where: { id: "legacy-jersey" } });
      expect(v.stock).toBe(99);
      expect(p.price).toBe(3333);
    });

    it("--sync restores catalogue text/price but still keeps stock", async () => {
      await seedCatalogue(prisma, data, { sync: true });
      const v = await prisma.productVariant.findUniqueOrThrow({ where: { productId_size: { productId: "legacy-jersey", size: "S" } } });
      const p = await prisma.product.findUniqueOrThrow({ where: { id: "legacy-jersey" } });
      expect(p.price).toBe(2999);
      expect(v.stock).toBe(99);
    });

    it("--sync --reset-stock restores stock, still without duplicates", async () => {
      const before = await counts();
      await seedCatalogue(prisma, data, { sync: true, resetStock: true });
      const v = await prisma.productVariant.findUniqueOrThrow({ where: { productId_size: { productId: "legacy-jersey", size: "S" } } });
      expect(v.stock).toBe(5);
      expect(await counts()).toEqual(before);
    });

    it("rejects invalid catalogue data before writing anything", async () => {
      const bad = { ...data, products: [{ ...fixtureProducts[0]!, price: 19.99 }] };
      await expect(seedCatalogue(prisma, bad)).rejects.toThrow();
    });
  });
});
