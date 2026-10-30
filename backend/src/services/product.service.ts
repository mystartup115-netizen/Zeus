import { prisma } from "../config/database";
import { Prisma } from "../generated/prisma/client";
import type { ProductListQuery } from "../validation/catalogue.validation";
import { toProductDTO, type ProductDTO } from "../utils/catalogueMapper";
import { AppError } from "../utils/AppError";

// Only ACTIVE products are public. DRAFT/ARCHIVED are reserved for the future admin phase.
const PUBLIC: Prisma.ProductWhereInput = { status: "ACTIVE" };

const withVariants = {
  variants: { orderBy: [{ sortOrder: "asc" }, { size: "asc" }] },
} satisfies Prisma.ProductInclude;

// Stable order: curated sortOrder first, id as tie-breaker (so pages never overlap or skip).
export const PRODUCT_ORDER: Prisma.ProductOrderByWithRelationInput[] = [{ sortOrder: "asc" }, { id: "asc" }];

// Each search word must match name, category or colour (case-insensitive).
// "%", "_" and "\" are escaped so they are matched literally, not as wildcards.
function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export function buildProductWhere(query: Pick<ProductListQuery, "q" | "category" | "collection">): Prisma.ProductWhereInput {
  const and: Prisma.ProductWhereInput[] = [PUBLIC];

  if (query.q) {
    const terms = query.q.split(/\s+/).filter(Boolean).slice(0, 5);
    for (const term of terms) {
      const t = escapeLike(term);
      and.push({
        OR: [
          { name: { contains: t, mode: "insensitive" } },
          { category: { contains: t, mode: "insensitive" } },
          { color: { contains: t, mode: "insensitive" } },
        ],
      });
    }
  }
  if (query.category) and.push({ category: { equals: query.category, mode: "insensitive" } });
  if (query.collection) and.push({ collectionKey: { equals: query.collection, mode: "insensitive" } });

  return { AND: and };
}

export async function listProducts(query: ProductListQuery) {
  const where = buildProductWhere(query);

  const [rows, total] = await Promise.all([
    prisma.product.findMany({
      where,
      include: withVariants,
      orderBy: PRODUCT_ORDER,
      skip: (query.page - 1) * query.limit,
      take: query.limit,
    }),
    prisma.product.count({ where }),
  ]);

  return {
    items: rows.map(toProductDTO),
    pagination: {
      page: query.page,
      limit: query.limit,
      total,
      totalPages: Math.ceil(total / query.limit),
    },
  };
}

export async function getProductById(id: string): Promise<ProductDTO> {
  const row = await prisma.product.findFirst({
    where: { id, ...PUBLIC },
    include: withVariants,
  });
  if (!row) throw AppError.notFound(`Product '${id}' not found`);
  return toProductDTO(row);
}

export async function listProductsByCollectionKey(collectionKey: string): Promise<ProductDTO[]> {
  const rows = await prisma.product.findMany({
    where: { AND: [PUBLIC, { collectionKey }] },
    include: withVariants,
    orderBy: PRODUCT_ORDER,
  });
  return rows.map(toProductDTO);
}

export async function listCategories() {
  const groups = await prisma.product.groupBy({
    by: ["category"],
    where: PUBLIC,
    _count: { _all: true },
    orderBy: { category: "asc" },
  });
  return groups.map((g) => ({ name: g.category, productCount: g._count._all }));
}
