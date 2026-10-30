import "dotenv/config";

if (!process.env.TEST_DATABASE_URL) {
  console.error("TEST_DATABASE_URL is not set. Add it to backend/.env (see .env.example) and apply migrations to it first.");
  process.exit(1);
}
