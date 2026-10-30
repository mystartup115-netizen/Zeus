// Shared by integration tests. Only usable when TEST_DATABASE_URL is set.
export const TEST_DB_URL = process.env.TEST_DATABASE_URL;

export function useTestDatabase(): string {
  if (!TEST_DB_URL) throw new Error("TEST_DATABASE_URL not set");
  const dbName = new URL(TEST_DB_URL).pathname.replace("/", "");
  // Safety: these tests DELETE all catalogue rows, so refuse anything not clearly a test DB.
  if (!/test/i.test(dbName)) throw new Error(`Refusing to run: database name "${dbName}" must contain "test"`);
  process.env.DATABASE_URL = TEST_DB_URL; // must happen before src/config/env is imported
  return dbName;
}
