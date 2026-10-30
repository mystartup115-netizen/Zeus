import "dotenv/config";
import { z } from "zod";

const schema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  PORT: z.coerce.number().int().positive().default(4000),
  CORS_ORIGINS: z.string().default("http://localhost:3000"),
  // Customer login sessions (Phase 3)
  SESSION_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(7),
  // "lax" suits a frontend on the same site (e.g. zeus.example + api.zeus.example).
  // "none" is only for a frontend on a different site and requires HTTPS (production). See README.
  SESSION_COOKIE_SAMESITE: z.enum(["lax", "strict", "none"]).default("lax"),
  // Optional here so the app (and the Phase 1 health tests) can load without a database.
  // The server checks it at startup; the database client throws a clear error if it is missing when used.
  DATABASE_URL: z
    .string()
    .optional()
    .refine((v) => v === undefined || v === "" || /^postgres(ql)?:\/\//.test(v), "DATABASE_URL must be a PostgreSQL connection string"),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid environment variables:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

const raw = parsed.data;

if (raw.SESSION_COOKIE_SAMESITE === "none" && raw.NODE_ENV !== "production") {
  console.error("Invalid environment variables: SESSION_COOKIE_SAMESITE=none requires NODE_ENV=production (HTTPS)");
  process.exit(1);
}

export const env = {
  nodeEnv: raw.NODE_ENV,
  isProduction: raw.NODE_ENV === "production",
  port: raw.PORT,
  corsOrigins: raw.CORS_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean),
  databaseUrl: raw.DATABASE_URL || undefined,
  session: {
    ttlMs: raw.SESSION_TTL_DAYS * 24 * 60 * 60 * 1000,
    cookie: {
      // "__Host-" prefix (production) makes browsers require Secure + Path=/ + no Domain.
      name: raw.NODE_ENV === "production" ? "__Host-zeus_session" : "zeus_session",
      sameSite: raw.SESSION_COOKIE_SAMESITE,
      secure: raw.NODE_ENV === "production",
    },
  },
} as const;
