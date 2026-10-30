import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import request from "supertest";

// Isolated tests: Prisma is mocked, no database. Real Argon2 and real middleware are used.
const prisma = vi.hoisted(() => ({
  user: { findUnique: vi.fn(), create: vi.fn(), update: vi.fn() },
  session: { findFirst: vi.fn(), create: vi.fn(), updateMany: vi.fn(), deleteMany: vi.fn() },
  $transaction: vi.fn(),
}));
vi.mock("../../src/config/database", () => ({ prisma, verifyDatabaseConnection: vi.fn(), disconnectDatabase: vi.fn() }));

import { createApp } from "../../src/app";
import { hashPassword } from "../../src/utils/password";
import { generateSessionToken, hashSessionToken } from "../../src/utils/sessionToken";

const app = createApp();
const ORIGIN = "http://localhost:3000";
const ID = "11111111-1111-4111-8111-111111111111";
const VALID = { name: "Ana Customer", email: "ana@example.com", password: "a-Very-Long-Passphrase-1" };

let knownHash: string;
beforeAll(async () => {
  knownHash = await hashPassword(VALID.password);
});

beforeEach(() => {
  vi.resetAllMocks();
  prisma.user.findUnique.mockResolvedValue(null);
  prisma.$transaction.mockResolvedValue([]);
  prisma.session.updateMany.mockResolvedValue({ count: 1 });
  prisma.session.deleteMany.mockResolvedValue({ count: 0 });
});

const post = (url: string) => request(app).post(url).set("Origin", ORIGIN);
const setCookies = (res: request.Response): string[] => (res.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
const sessionCookie = (res: request.Response) => setCookies(res).find((c) => c.startsWith("zeus_session="));
const logged = (token = generateSessionToken()) => {
  prisma.session.findFirst.mockResolvedValue({ id: "s1", user: { id: ID, name: "Ana Customer", email: "ana@example.com", role: "CUSTOMER" } });
  return `zeus_session=${token}`;
};

describe("POST /auth/register", () => {
  it.each([
    ["missing name", { email: VALID.email, password: VALID.password }],
    ["blank name", { ...VALID, name: "   " }],
    ["invalid email", { ...VALID, email: "not-an-email" }],
    ["short password", { ...VALID, password: "short" }],
    ["huge password", { ...VALID, password: "x".repeat(129) }],
    ["unknown field role", { ...VALID, role: "ADMIN" }],
    ["unknown field id", { ...VALID, id: ID }],
  ])("rejects %s with 400 and never touches the database", async (_label, body) => {
    const res = await post("/api/v1/auth/register").send(body);
    expect(res.status).toBe(400);
    expect(res.body).toMatchObject({ success: false, error: { code: "VALIDATION_ERROR" } });
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("creates a CUSTOMER, hashes the password, stores only a token hash and sets a hardened cookie", async () => {
    prisma.user.create.mockResolvedValue({ id: ID, name: "Ana Customer", email: "ana@example.com" });
    const res = await post("/api/v1/auth/register").send({ ...VALID, name: "  Ana Customer ", email: "  ANA@Example.COM " });

    expect(res.status).toBe(201);
    expect(res.body).toEqual({ success: true, data: { customer: { id: ID, name: "Ana Customer", email: "ana@example.com" } } });

    const data = prisma.user.create.mock.calls[0]![0].data;
    expect(data.email).toBe("ana@example.com"); // normalised
    expect(data.name).toBe("Ana Customer");
    expect(data.role).toBe("CUSTOMER");
    expect(data.passwordHash).toMatch(/^\$argon2id\$/);
    expect(JSON.stringify(data)).not.toContain(VALID.password);

    const cookie = sessionCookie(res)!;
    const token = cookie.split(";")[0]!.split("=")[1]!;
    expect(data.sessions.create.tokenHash).toBe(hashSessionToken(token));
    expect(data.sessions.create.tokenHash).not.toBe(token);
    expect(JSON.stringify(data)).not.toContain(token); // raw token never reaches the database
    expect(cookie).toMatch(/HttpOnly/i);
    expect(cookie).toMatch(/SameSite=Lax/i);
    expect(cookie).toMatch(/Path=\//);
    expect(cookie).toMatch(/Max-Age=604800/);
    expect(cookie).not.toMatch(/Secure/i); // development over http
    expect(res.headers["cache-control"]).toBe("no-store");
    expect(JSON.stringify(res.body)).not.toMatch(/argon2|passwordHash|tokenHash/);
    expect(JSON.stringify(res.body)).not.toContain(token);
  });

  it("returns 409 for an email that already exists", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: ID });
    const res = await post("/api/v1/auth/register").send(VALID);
    expect(res.status).toBe(409);
    expect(res.body.error.code).toBe("EMAIL_ALREADY_REGISTERED");
    expect(prisma.user.create).not.toHaveBeenCalled();
  });

  it("returns 409 (not 500) when two registrations race and the unique index fires", async () => {
    prisma.user.create.mockRejectedValue(Object.assign(new Error("Unique constraint failed"), { code: "P2002" }));
    const res = await post("/api/v1/auth/register").send(VALID);
    expect(res.status).toBe(409);
  });
});

describe("POST /auth/login", () => {
  it("gives the identical generic answer for an unknown email and a wrong password", async () => {
    const unknown = await post("/api/v1/auth/login").send({ email: "nobody@example.com", password: "whatever-password" });

    prisma.user.findUnique.mockResolvedValue({ id: ID, name: "Ana", email: "ana@example.com", passwordHash: knownHash });
    const wrong = await post("/api/v1/auth/login").send({ email: "ana@example.com", password: "wrong-password-123" });

    expect(unknown.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(unknown.body).toEqual(wrong.body);
    expect(unknown.body.error).toEqual({ code: "INVALID_CREDENTIALS", message: "Invalid email or password" });
    expect(sessionCookie(unknown)).toBeUndefined();
    expect(sessionCookie(wrong)).toBeUndefined();
    expect(prisma.session.create).not.toHaveBeenCalled();
  });

  it("logs in with the right password and returns safe customer data", async () => {
    prisma.user.findUnique.mockResolvedValue({ id: ID, name: "Ana Customer", email: "ana@example.com", role: "CUSTOMER", passwordHash: knownHash });
    const res = await post("/api/v1/auth/login").send({ email: "ANA@example.com", password: VALID.password });
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { customer: { id: ID, name: "Ana Customer", email: "ana@example.com" } } });
    expect(sessionCookie(res)).toBeDefined();
    expect(prisma.user.findUnique).toHaveBeenCalledWith({ where: { email: "ana@example.com" } });
    expect(prisma.session.create.mock.calls[0]![0].data.tokenHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it("rejects unknown fields and malformed input with 400", async () => {
    expect((await post("/api/v1/auth/login").send({ email: "ana@example.com", password: "x", role: "ADMIN" })).status).toBe(400);
    expect((await post("/api/v1/auth/login").send({ email: "bad", password: "x" })).status).toBe(400);
    expect((await post("/api/v1/auth/login").send({})).status).toBe(400);
  });
});

describe("GET/PATCH /auth/me", () => {
  it("returns 401 without a cookie", async () => {
    const res = await request(app).get("/api/v1/auth/me");
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({ success: false, error: { code: "UNAUTHORIZED" } });
  });

  it("returns 401 for a malformed token without querying the database", async () => {
    const res = await request(app).get("/api/v1/auth/me").set("Cookie", "zeus_session=garbage");
    expect(res.status).toBe(401);
    expect(prisma.session.findFirst).not.toHaveBeenCalled();
  });

  it("returns 401 and clears the cookie for an unknown, expired or revoked token", async () => {
    prisma.session.findFirst.mockResolvedValue(null);
    const res = await request(app).get("/api/v1/auth/me").set("Cookie", `zeus_session=${generateSessionToken()}`);
    expect(res.status).toBe(401);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    const where = prisma.session.findFirst.mock.calls[0]![0].where;
    expect(where.revokedAt).toBeNull(); // revoked sessions never match
    expect(where.expiresAt.gt).toBeInstanceOf(Date); // expired sessions never match
  });

  it("returns only id, name and email (no role, hash or token)", async () => {
    const res = await request(app).get("/api/v1/auth/me").set("Cookie", logged());
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { customer: { id: ID, name: "Ana Customer", email: "ana@example.com" } } });
  });

  it("PATCH updates only the name of the session's customer, ignoring any id in the request", async () => {
    prisma.user.update.mockResolvedValue({ id: ID, name: "New Name", email: "ana@example.com" });
    const res = await request(app).patch("/api/v1/auth/me").set("Origin", ORIGIN).set("Cookie", logged()).send({ name: " New Name " });
    expect(res.status).toBe(200);
    expect(res.body.data.customer.name).toBe("New Name");
    expect(prisma.user.update.mock.calls[0]![0]).toMatchObject({ where: { id: ID }, data: { name: "New Name" } });
  });

  it.each([{ email: "x@example.com" }, { role: "ADMIN" }, { id: "other" }, { name: "Ok", role: "ADMIN" }, { name: "" }, {}])(
    "PATCH rejects %j with 400",
    async (body) => {
      const res = await request(app).patch("/api/v1/auth/me").set("Origin", ORIGIN).set("Cookie", logged()).send(body);
      expect(res.status).toBe(400);
      expect(prisma.user.update).not.toHaveBeenCalled();
    },
  );

  it("PATCH requires authentication", async () => {
    const res = await post("/api/v1/auth/me".replace("/me", "/me")).send({});
    expect([401, 404]).toContain(res.status); // POST /me does not exist
    const patch = await request(app).patch("/api/v1/auth/me").set("Origin", ORIGIN).send({ name: "X" });
    expect(patch.status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  it("revokes the session and clears the cookie", async () => {
    const token = generateSessionToken();
    const res = await post("/api/v1/auth/logout").set("Cookie", `zeus_session=${token}`);
    expect(res.status).toBe(200);
    expect(res.body).toEqual({ success: true, data: { loggedOut: true } });
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(prisma.session.updateMany).toHaveBeenCalledWith({ where: { tokenHash: hashSessionToken(token), revokedAt: null }, data: { revokedAt: expect.any(Date) } });
  });

  it("is safe to repeat and safe without a session", async () => {
    expect((await post("/api/v1/auth/logout")).status).toBe(200);
    expect((await post("/api/v1/auth/logout").set("Cookie", "zeus_session=junk")).status).toBe(200);
    expect(prisma.session.updateMany).not.toHaveBeenCalled();
  });
});

describe("POST /auth/change-password", () => {
  const body = { currentPassword: VALID.password, newPassword: "Another-Long-Passphrase-2" };

  it("requires authentication", async () => {
    expect((await post("/api/v1/auth/change-password").send(body)).status).toBe(401);
  });

  it("rejects an incorrect current password and keeps sessions intact", async () => {
    prisma.user.findUnique.mockResolvedValue({ passwordHash: knownHash });
    const res = await post("/api/v1/auth/change-password").set("Cookie", logged()).send({ ...body, currentPassword: "wrong-current-pass" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("INVALID_CURRENT_PASSWORD");
    expect(prisma.$transaction).not.toHaveBeenCalled();
  });

  it("rejects weak or unchanged new passwords", async () => {
    const cookie = logged();
    expect((await post("/api/v1/auth/change-password").set("Cookie", cookie).send({ ...body, newPassword: "short" })).status).toBe(400);
    expect((await post("/api/v1/auth/change-password").set("Cookie", cookie).send({ ...body, newPassword: body.currentPassword })).status).toBe(400);
    expect((await post("/api/v1/auth/change-password").set("Cookie", cookie).send({ ...body, extra: 1 })).status).toBe(400);
  });

  it("stores a new Argon2id hash, revokes all sessions in one transaction and clears the cookie", async () => {
    prisma.user.findUnique.mockResolvedValue({ passwordHash: knownHash });
    const cookie = logged();
    const res = await post("/api/v1/auth/change-password").set("Cookie", cookie).send(body);
    expect(res.status).toBe(200);
    expect(res.body.data.message).toMatch(/log in again/i);
    expect(sessionCookie(res)).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.user.update.mock.calls[0]![0].data.passwordHash).toMatch(/^\$argon2id\$/);
    expect(JSON.stringify(prisma.user.update.mock.calls[0]![0])).not.toContain(body.newPassword);
    expect(prisma.session.updateMany).toHaveBeenCalledWith({ where: { userId: ID, revokedAt: null }, data: { revokedAt: expect.any(Date) } });
  });
});

describe("CSRF / origin protection", () => {
  it("blocks cookie-authenticated requests from a foreign origin", async () => {
    const res = await request(app).post("/api/v1/auth/logout").set("Origin", "https://evil.example").set("Cookie", `zeus_session=${generateSessionToken()}`);
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe("ORIGIN_NOT_ALLOWED");
    expect(prisma.session.updateMany).not.toHaveBeenCalled();
  });

  it("blocks the opaque 'null' origin and look-alike origins", async () => {
    for (const origin of ["null", "http://localhost:3000.evil.example", "https://localhost:3000", "http://localhost:3001"]) {
      const res = await request(app).post("/api/v1/auth/logout").set("Origin", origin);
      expect(res.status, origin).toBe(403);
    }
  });

  it("blocks a state-changing request that carries the session cookie but no Origin/Referer", async () => {
    const res = await request(app).post("/api/v1/auth/logout").set("Cookie", `zeus_session=${generateSessionToken()}`);
    expect(res.status).toBe(403);
  });

  it("falls back to Referer when Origin is absent", async () => {
    const ok = await request(app).post("/api/v1/auth/logout").set("Referer", `${ORIGIN}/account`).set("Cookie", `zeus_session=${generateSessionToken()}`);
    expect(ok.status).toBe(200);
    const bad = await request(app).post("/api/v1/auth/logout").set("Referer", "https://evil.example/x").set("Cookie", `zeus_session=${generateSessionToken()}`);
    expect(bad.status).toBe(403);
  });

  it("allows cookie-less non-browser clients (no Origin) and the configured frontend origin", async () => {
    expect((await request(app).post("/api/v1/auth/logout")).status).toBe(200);
    expect((await post("/api/v1/auth/logout")).status).toBe(200);
  });

  it("does not affect GET requests", async () => {
    expect((await request(app).get("/api/v1/health").set("Origin", "https://evil.example")).status).toBe(200);
  });

  it("only lets the configured frontend origin read credentialed responses (CORS)", async () => {
    const ok = await request(app).options("/api/v1/auth/me").set("Origin", ORIGIN).set("Access-Control-Request-Method", "PATCH");
    expect(ok.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(ok.headers["access-control-allow-credentials"]).toBe("true");
    const bad = await request(app).options("/api/v1/auth/me").set("Origin", "https://evil.example").set("Access-Control-Request-Method", "PATCH");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
