import { beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

const prisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  session: { findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("../../src/config/database", () => ({ prisma, verifyDatabaseConnection: vi.fn(), disconnectDatabase: vi.fn() }));

const ORIGIN = "http://localhost:3000";
let app: import("express").Express;

// Fresh modules per test => fresh in-memory rate-limit counters.
beforeEach(async () => {
  vi.resetModules();
  vi.resetAllMocks();
  prisma.user.findUnique.mockResolvedValue(null);
  app = (await import("../../src/app.js")).createApp();
});

const login = (email: string) => request(app).post("/api/v1/auth/login").set("Origin", ORIGIN).send({ email, password: "wrong-password-123" });

describe("login rate limiting", () => {
  it("blocks the 6th failed attempt for the same email, with a 429 in the standard error shape", async () => {
    for (let i = 0; i < 5; i++) expect((await login("victim@example.com")).status).toBe(401);
    const blocked = await login("victim@example.com");
    expect(blocked.status).toBe(429);
    expect(blocked.body).toMatchObject({ success: false, error: { code: "RATE_LIMITED" } });
    expect(blocked.headers["ratelimit"] ?? blocked.headers["ratelimit-policy"]).toBeDefined();
  });

  it("does not lock out a different email from the same IP", async () => {
    for (let i = 0; i < 6; i++) await login("victim@example.com");
    expect((await login("someone-else@example.com")).status).toBe(401);
  });

  it("blocks an IP that sprays many different emails (21st failure)", async () => {
    for (let i = 0; i < 20; i++) expect((await login(`user${i}@example.com`)).status).toBe(401);
    expect((await login("user99@example.com")).status).toBe(429);
  });
});

describe("registration rate limiting", () => {
  it("allows 10 attempts per hour per IP, then returns 429", async () => {
    const attempt = () => request(app).post("/api/v1/auth/register").set("Origin", ORIGIN).send({});
    for (let i = 0; i < 10; i++) expect((await attempt()).status).toBe(400);
    const blocked = await attempt();
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
  });
});
