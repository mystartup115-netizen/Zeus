import "dotenv/config"; // lets TEST_DATABASE_URL live in .env
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "node",
    include: ["tests/unit/**/*.test.ts", "tests/integration/**/*.test.ts"],
    // Integration tests share one database, so test files run one after another.
    fileParallelism: false,
    env: {
      NODE_ENV: "test",
      CORS_ORIGINS: "http://localhost:3000",
      // Dummy value: unit tests mock Prisma. Integration tests replace it with TEST_DATABASE_URL.
      DATABASE_URL: "postgresql://unit:unit@localhost:5432/zeus_unit_mock",
    },
  },
});
