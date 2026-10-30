import fs from "node:fs";
import path from "node:path";
import { prisma } from "../src/config/database";
import { env } from "../src/config/env";
import { seedCatalogue } from "./seedCatalogue";

// Reads the REAL frontend catalogue (Zeus/src/data/catalogue.ts) so there is one source of truth.
// Override with SEED_CATALOGUE_PATH if your file lives elsewhere.
const DEFAULT_CATALOGUE = path.resolve(__dirname, "../../src/data/catalogue.ts");

const isObjectArray = (v: unknown): v is Record<string, unknown>[] =>
  Array.isArray(v) && v.length > 0 && typeof v[0] === "object" && v[0] !== null;

function findArrays(mod: Record<string, unknown>) {
  const entries = Object.entries({ ...mod, ...((mod.default as object) ?? {}) });
  const products = entries.find(([, v]) => isObjectArray(v) && "variants" in v[0]!);
  const collections = entries.find(([, v]) => isObjectArray(v) && "tagline" in v[0]!);
  return { products, collections };
}

async function main() {
  const args = new Set(process.argv.slice(2));
  const sync = args.has("--sync");
  const resetStock = args.has("--reset-stock");

  if (env.isProduction && process.env.SEED_ALLOW_PRODUCTION !== "true") {
    throw new Error("Refusing to seed while NODE_ENV=production. Set SEED_ALLOW_PRODUCTION=true if you really mean it.");
  }
  if (resetStock && !sync) throw new Error("--reset-stock requires --sync");

  const cataloguePath = path.resolve(process.env.SEED_CATALOGUE_PATH ?? DEFAULT_CATALOGUE);
  if (!fs.existsSync(cataloguePath)) {
    throw new Error(`Catalogue file not found: ${cataloguePath}\nRun from Zeus/backend, or set SEED_CATALOGUE_PATH.`);
  }

  // eslint-disable-next-line @typescript-eslint/no-require-imports
  let found = findArrays(require(cataloguePath));

  // Collections might live in a sibling file under src/data/
  if (!found.collections) {
    const dir = path.dirname(cataloguePath);
    for (const f of fs.readdirSync(dir).filter((n) => /\.ts$/.test(n) && !n.endsWith(".d.ts"))) {
      const other = path.join(dir, f);
      if (other === cataloguePath) continue;
      try {
        // eslint-disable-next-line @typescript-eslint/no-require-imports
        const c = findArrays(require(other)).collections;
        if (c) { found = { ...found, collections: c }; break; }
      } catch { /* ignore unrelated files */ }
    }
  }

  if (!found.products) throw new Error("Could not find a products array (items with `variants`) in the catalogue file.");
  if (!found.collections) throw new Error("Could not find a collections array (items with `tagline`) in src/data/.");

  console.log(`Seeding from ${path.relative(process.cwd(), cataloguePath)} (products: ${found.products[0]}, collections: ${found.collections[0]})`);
  console.log(`Mode: ${sync ? (resetStock ? "sync + reset stock" : "sync (stock untouched)") : "create-only (existing rows untouched)"}`);

  const summary = await seedCatalogue(
    prisma,
    { products: found.products[1] as unknown[], collections: found.collections[1] as unknown[] },
    { sync, resetStock },
  );
  console.table(summary);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err instanceof Error ? err.message : err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
