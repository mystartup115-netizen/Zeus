import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";
import { env } from "./env";

class DatabaseNotConfiguredError extends Error {
  constructor() {
    super("DATABASE_URL is not set. Copy .env.example to .env and set it.");
    this.name = "DatabaseNotConfiguredError";
  }
}

// One shared client per process (survives dev reloads). Created on first use, so importing the app
// never needs a database; only code that actually queries does.
const globalForPrisma = globalThis as unknown as { __zeusPrisma?: PrismaClient };

function getClient(): PrismaClient {
  if (globalForPrisma.__zeusPrisma) return globalForPrisma.__zeusPrisma;
  if (!env.databaseUrl) throw new DatabaseNotConfiguredError();
  const client = new PrismaClient({
    adapter: new PrismaPg({ connectionString: env.databaseUrl }),
    log: env.isProduction ? ["error"] : ["warn", "error"],
  });
  globalForPrisma.__zeusPrisma = client;
  return client;
}

/** The shared Prisma client. Use it like a normal PrismaClient: `prisma.product.findMany(...)`. */
export const prisma: PrismaClient = new Proxy({} as PrismaClient, {
  get(_target, prop) {
    const client = getClient();
    const value = Reflect.get(client, prop);
    return typeof value === "function" ? value.bind(client) : value;
  },
});

/** Throws if PostgreSQL cannot be reached. Used at startup so we fail fast with a clear message. */
export async function verifyDatabaseConnection(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}

export async function disconnectDatabase(): Promise<void> {
  if (globalForPrisma.__zeusPrisma) await globalForPrisma.__zeusPrisma.$disconnect();
}
