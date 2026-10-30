import { createApp } from "./app";
import { env } from "./config/env";
import { disconnectDatabase, verifyDatabaseConnection } from "./config/database";

async function main() {
  try {
    await verifyDatabaseConnection();
  } catch (err) {
    console.error("Could not connect to PostgreSQL. Check that it is running and that DATABASE_URL in .env is correct.");
    console.error(`Reason: ${(err as { code?: string }).code ?? (err as Error).message ?? (err as Error).name}`);
    process.exit(1);
  }

  const app = createApp();

  const server = app.listen(env.port, () => {
    console.log(`Zeus API running on http://localhost:${env.port}/api/v1 [${env.nodeEnv}]`);
  });

  function shutdown(signal: string) {
    console.log(`${signal} received, shutting down...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
    setTimeout(() => process.exit(1), 10_000).unref();
  }

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

main();
