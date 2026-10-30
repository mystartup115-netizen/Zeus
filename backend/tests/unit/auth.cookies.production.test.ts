import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const prisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), create: vi.fn() },
  session: { findFirst: vi.fn(), updateMany: vi.fn() },
}));
vi.mock("../../src/config/database", () => ({ prisma, verifyDatabaseConnection: vi.fn(), disconnectDatabase: vi.fn() }));

const ID = "11111111-1111-4111-8111-111111111111";

async function appWith(env: Record<string, string>) {
  vi.resetModules();
  for (const [k, v] of Object.entries(env)) vi.stubEnv(k, v);
  return (await import("../../src/app.js")).createApp();
}

beforeEach(() => {
  vi.resetAllMocks();
  prisma.user.findUnique.mockResolvedValue(null);
  prisma.user.create.mockResolvedValue({ id: ID, name: "Ana Customer", email: "ana@example.com" });
});
afterEach(() => vi.unstubAllEnvs());

const register = (app: import("express").Express, origin: string) =>
  request(app).post("/api/v1/auth/register").set("Origin", origin).send({ name: "Ana Customer", email: "ana@example.com", password: "a-Very-Long-Passphrase-1" });

const cookieOf = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[])[0]!;

describe("session cookie in production", () => {
  it("is __Host- prefixed, Secure, HttpOnly, SameSite=Lax, Path=/ and has no Domain", async () => {
    const app = await appWith({ NODE_ENV: "production", CORS_ORIGINS: "https://zeus.example" });
    const res = await register(app, "https://zeus.example");
    expect(res.status).toBe(201);
    const cookie = cookieOf(res);
    expect(cookie).toMatch(/^__Host-zeus_session=/);
    expect(cookie).toMatch(/; Secure/i);
    expect(cookie).toMatch(/; HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).not.toMatch(/Domain=/i);
  });

  it("supports SameSite=None (cross-site frontend) only together with Secure", async () => {
    const app = await appWith({ NODE_ENV: "production", CORS_ORIGINS: "https://shop.example", SESSION_COOKIE_SAMESITE: "none" });
    const cookie = cookieOf(await register(app, "https://shop.example"));
    expect(cookie).toMatch(/SameSite=None/i);
    expect(cookie).toMatch(/; Secure/i);
  });

  it("honours SESSION_TTL_DAYS", async () => {
    const app = await appWith({ NODE_ENV: "production", CORS_ORIGINS: "https://zeus.example", SESSION_TTL_DAYS: "1" });
    expect(cookieOf(await register(app, "https://zeus.example"))).toMatch(/Max-Age=86400/);
  });

  it("refuses to start with SameSite=None outside production", async () => {
    const exit = vi.spyOn(process, "exit").mockImplementation((() => { throw new Error("exit"); }) as never);
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.resetModules();
    vi.stubEnv("SESSION_COOKIE_SAMESITE", "none");
    await expect(import("../../src/config/env.js")).rejects.toThrow("exit");
    expect(exit).toHaveBeenCalledWith(1);
    exit.mockRestore();
  });
});
