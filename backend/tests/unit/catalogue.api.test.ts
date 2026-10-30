import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

// Isolated tests: Prisma is mocked, so no database is needed.
const prisma = vi.hoisted(() => ({
  product: { findMany: vi.fn(), count: vi.fn(), findFirst: vi.fn(), groupBy: vi.fn() },
  collection: { findMany: vi.fn(), findUnique: vi.fn() },
}));
vi.mock("../../src/config/database", () => ({ prisma, verifyDatabaseConnection: vi.fn(), disconnectDatabase: vi.fn() }));

import { createApp } from "../../src/app";
import { fixtureProducts } from "../fixtures/catalogue";

const app = createApp();

// A DB row as Prisma would return it
function row(p = fixtureProducts[0]!) {
  const { collection, variants, rating, ...rest } = p;
  return { ...rest, collectionKey: collection, collectionId: collection, rating: { toString: () => String(rating) }, status: "ACTIVE", variants: variants.map((v) => ({ ...v })) };
}

const FRONTEND_PRODUCT_KEYS = ["category", "collection", "color", "description", "id", "image", "images", "material", "name", "price", "rating", "reviews", "variants"];

beforeEach(() => {
  vi.resetAllMocks();
  prisma.product.findMany.mockResolvedValue([row()]);
  prisma.product.count.mockResolvedValue(1);
});

describe("GET /products", () => {
  it("returns products in the frontend Product shape with pagination metadata", async () => {
    const res = await request(app).get("/api/v1/products");
    expect(res.status).toBe(200);
    expect(res.body.data.pagination).toEqual({ page: 1, limit: 12, total: 1, totalPages: 1 });
    const item = res.body.data.items[0];
    expect(Object.keys(item).sort()).toEqual(FRONTEND_PRODUCT_KEYS);
    expect(item.collection).toBe("legacy");
    expect(item.rating).toBe(4.8);
    expect(item.variants[0]).toEqual({ size: "S", stock: 5 });
  });

  it("returns an empty list cleanly", async () => {
    prisma.product.findMany.mockResolvedValue([]);
    prisma.product.count.mockResolvedValue(0);
    const res = await request(app).get("/api/v1/products?q=zzz");
    expect(res.status).toBe(200);
    expect(res.body.data).toEqual({ items: [], pagination: { page: 1, limit: 12, total: 0, totalPages: 0 } });
  });

  it("builds a case-insensitive search across name, category and colour", async () => {
    await request(app).get("/api/v1/products?q=jersey");
    const where = prisma.product.findMany.mock.calls[0]![0].where;
    expect(JSON.stringify(where)).toContain('"mode":"insensitive"');
    expect(where.AND).toContainEqual({
      OR: [
        { name: { contains: "jersey", mode: "insensitive" } },
        { category: { contains: "jersey", mode: "insensitive" } },
        { color: { contains: "jersey", mode: "insensitive" } },
      ],
    });
  });

  it("combines category and collection filters and only exposes ACTIVE products", async () => {
    await request(app).get("/api/v1/products?category=Footwear&collection=velocity");
    const where = prisma.product.findMany.mock.calls[0]![0].where;
    expect(where.AND).toContainEqual({ status: "ACTIVE" });
    expect(where.AND).toContainEqual({ category: { equals: "Footwear", mode: "insensitive" } });
    expect(where.AND).toContainEqual({ collectionKey: { equals: "velocity", mode: "insensitive" } });
  });

  it("applies pagination with a stable order", async () => {
    prisma.product.count.mockResolvedValue(25);
    const res = await request(app).get("/api/v1/products?page=3&limit=10");
    const args = prisma.product.findMany.mock.calls[0]![0];
    expect(args.skip).toBe(20);
    expect(args.take).toBe(10);
    expect(args.orderBy).toEqual([{ sortOrder: "asc" }, { id: "asc" }]);
    expect(res.body.data.pagination).toEqual({ page: 3, limit: 10, total: 25, totalPages: 3 });
  });

  it.each(["page=0", "page=-1", "page=abc", "limit=0", "limit=51", "limit=1.5", "q=a&q=b", `q=${"x".repeat(101)}`])(
    "rejects invalid query '%s' without touching the database",
    async (qs) => {
      const res = await request(app).get(`/api/v1/products?${qs}`);
      expect(res.status).toBe(400);
      expect(res.body.error.code).toBe("VALIDATION_ERROR");
      expect(prisma.product.findMany).not.toHaveBeenCalled();
    },
  );
});

describe("GET /products/:id", () => {
  it("returns one product", async () => {
    prisma.product.findFirst.mockResolvedValue(row());
    const res = await request(app).get("/api/v1/products/legacy-jersey");
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe("legacy-jersey");
    expect(Object.keys(res.body.data).sort()).toEqual(FRONTEND_PRODUCT_KEYS);
  });

  it("returns 404 JSON for an unknown product", async () => {
    prisma.product.findFirst.mockResolvedValue(null);
    const res = await request(app).get("/api/v1/products/does-not-exist");
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ success: false, error: { code: "NOT_FOUND" } });
  });

  it("rejects malformed ids with 400", async () => {
    const res = await request(app).get("/api/v1/products/bad%20id!");
    expect(res.status).toBe(400);
  });
});

describe("collections and categories", () => {
  it("lists collections in the frontend Collection shape", async () => {
    prisma.collection.findMany.mockResolvedValue([
      { id: "legacy", name: "Legacy", segment: "Heritage", tagline: "t", image: "/i.webp", sortOrder: 0, createdAt: new Date(), updatedAt: new Date() },
    ]);
    const res = await request(app).get("/api/v1/collections");
    expect(res.status).toBe(200);
    expect(Object.keys(res.body.data.items[0]).sort()).toEqual(["id", "image", "name", "segment", "tagline"]);
  });

  it("returns collection details with its products", async () => {
    prisma.collection.findUnique.mockResolvedValue({ id: "legacy", name: "Legacy", segment: "s", tagline: "t", image: "/i.webp" });
    const res = await request(app).get("/api/v1/collections/legacy");
    expect(res.status).toBe(200);
    expect(res.body.data.id).toBe("legacy");
    expect(res.body.data.products).toHaveLength(1);
  });

  it("returns 404 for an unknown collection", async () => {
    prisma.collection.findUnique.mockResolvedValue(null);
    const res = await request(app).get("/api/v1/collections/noir");
    expect(res.status).toBe(404);
  });

  it("lists categories with counts", async () => {
    prisma.product.groupBy.mockResolvedValue([{ category: "Footwear", _count: { _all: 2 } }]);
    const res = await request(app).get("/api/v1/categories");
    expect(res.body.data.items).toEqual([{ name: "Footwear", productCount: 2 }]);
  });
});

describe("database failures", () => {
  it("returns 503 without leaking details when PostgreSQL is unreachable", async () => {
    prisma.product.findMany.mockRejectedValue(Object.assign(new Error("connect ECONNREFUSED 10.0.0.5:5432 password=secret"), { code: "ECONNREFUSED" }));
    const res = await request(app).get("/api/v1/products");
    expect(res.status).toBe(503);
    expect(JSON.stringify(res.body)).not.toMatch(/ECONNREFUSED|10\.0\.0\.5|secret/);
  });

  it("returns a generic 500 for other database errors", async () => {
    prisma.product.findMany.mockRejectedValue(Object.assign(new Error('relation "products" does not exist'), { name: "PrismaClientKnownRequestError", code: "P2021" }));
    const res = await request(app).get("/api/v1/products");
    expect(res.status).toBe(500);
    expect(JSON.stringify(res.body)).not.toMatch(/relation|products"/);
  });
});
