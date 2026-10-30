import { prisma } from "../config/database";
import { toCollectionDTO } from "../utils/catalogueMapper";
import { AppError } from "../utils/AppError";
import { listProductsByCollectionKey } from "./product.service";

const ORDER = [{ sortOrder: "asc" as const }, { id: "asc" as const }];

// Every row in `collections` is public in Phase 2. Product collection keys that have no row
// (e.g. "noir") are intentionally NOT listed here; their products still appear in /products.
export async function listCollections() {
  const rows = await prisma.collection.findMany({ orderBy: ORDER });
  return rows.map(toCollectionDTO);
}

export async function getCollectionById(id: string) {
  const row = await prisma.collection.findUnique({ where: { id } });
  if (!row) throw AppError.notFound(`Collection '${id}' not found`);
  const products = await listProductsByCollectionKey(row.id);
  return { ...toCollectionDTO(row), products };
}
