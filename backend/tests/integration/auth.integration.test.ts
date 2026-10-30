import { createHash } from "node:crypto";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import request from "supertest";
import { TEST_DB_URL, useTestDatabase } from "./helpers";

// Runs only when TEST_DATABASE_URL points at a migrated PostgreSQL test database.
// Only rows for @auth-test.zeus.example emails are ever deleted: the catalogue is never touched.
const DOMAIN = "@auth-test.zeus.example";
const ORIGIN = "http://localhost:3000";
const PASSWORD = "a-Very-Long-Passphrase-1";
const NEW_PASSWORD = "Another-Long-Passphrase-2";
let n = 0;
const uniqueEmail = (label: string) => `${label}-${Date.now()}-${n++}${DOMAIN}`;
const sha256 = (s: string) => createHash("sha256").update(s).digest("hex");

describe.skipIf(!TEST_DB_URL)("auth against real PostgreSQL", () => {
  let app: import("express").Express;
  let prisma: typeof import("../../src/config/database.js").prisma;
  let registerCustomer: typeof import("../../src/services/auth.service.js").registerCustomer;
  let productCountBefore = 0;
  const seenBodies: string[] = []; // every response body, scanned at the end for secrets
  const issuedTokens: string[] = [];

  beforeAll(async () => {
    useTestDatabase();
    ({ prisma } = await import("../../src/config/database.js"));
    ({ registerCustomer } = await import("../../src/services/auth.service.js"));
    app = (await import("../../src/app.js")).createApp();
    await prisma.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    productCountBefore = await prisma.product.count();
  });

  afterAll(async () => {
    await prisma?.user.deleteMany({ where: { email: { endsWith: DOMAIN } } });
    await prisma?.$disconnect();
  });

  // ---- helpers ----
  const track = (res: request.Response) => {
    seenBodies.push(res.text ?? "");
    for (const c of (res.headers["set-cookie"] as unknown as string[] | undefined) ?? []) {
      const token = c.split(";")[0]!.split("=")[1];
      if (token) issuedTokens.push(token);
    }
    return res;
  };
  const cookieHeaders = (res: request.Response) => (res.headers["set-cookie"] as unknown as string[] | undefined) ?? [];
  const tokenFrom = (res: request.Response) => cookieHeaders(res)[0]!.split(";")[0]!.split("=")[1]!;
  const send = async (method: "get" | "post" | "patch", url: string, opts: { cookie?: string; body?: object; origin?: string | null } = {}) => {
    let r = request(app)[method](`/api/v1${url}`);
    if (opts.origin !== null) r = r.set("Origin", opts.origin ?? ORIGIN);
    if (opts.cookie) r = r.set("Cookie", `zeus_session=${opts.cookie}`);
    return track(await (opts.body ? r.send(opts.body) : r));
  };
  const register = (email: string, extra: object = {}) =>
    send("post", "/auth/register", { body: { name: "Test Customer", email, password: PASSWORD, ...extra } });
  const login = (email: string, password = PASSWORD) => send("post", "/auth/login", { body: { email, password } });
  /** Creates a user without going through the HTTP register limiter, then logs in over HTTP. */
  const customer = async (label: string) => {
    const email = uniqueEmail(label);
    await registerCustomer({ name: "Test Customer", email, password: PASSWORD });
    const res = await login(email);
    expect(res.status).toBe(200);
    return { email, token: tokenFrom(res), id: res.body.data.customer.id as string };
  };

  // ---- 1. registration ----
  it("registers a customer: 201, hardened cookie, hashed password, hashed session token", async () => {
    const email = uniqueEmail("reg");
    const res = await register(email.toUpperCase().replace(DOMAIN.toUpperCase(), DOMAIN));
    expect(res.status).toBe(201);
    expect(res.body.data.customer).toEqual({ id: expect.stringMatching(/^[0-9a-f-]{36}$/), name: "Test Customer", email });
    expect(Object.keys(res.body.data.customer).sort()).toEqual(["email", "id", "name"]);

    const token = tokenFrom(res);
    expect(cookieHeaders(res)[0]).toMatch(/HttpOnly/i);
    expect(cookieHeaders(res)[0]).toMatch(/SameSite=Lax/i);

    const user = await prisma.user.findUniqueOrThrow({ where: { email } });
    expect(user.role).toBe("CUSTOMER");
    expect(user.passwordHash).toMatch(/^\$argon2id\$/);
    expect(user.passwordHash).not.toContain(PASSWORD);

    const sessions = await prisma.session.findMany({ where: { userId: user.id } });
    expect(sessions).toHaveLength(1);
    expect(sessions[0]!.tokenHash).toBe(sha256(token));
    expect(sessions[0]!.tokenHash).not.toBe(token);
    expect(sessions[0]!.revokedAt).toBeNull();
    const ttlDays = (sessions[0]!.expiresAt.getTime() - Date.now()) / 86_400_000;
    expect(ttlDays).toBeGreaterThan(6.9);
    expect(ttlDays).toBeLessThanOrEqual(7);
    // The raw token exists nowhere in the database
    const rawHits = await prisma.$queryRaw<{ n: bigint }[]>`SELECT count(*) AS n FROM sessions WHERE "tokenHash" = ${token} OR "id"::text = ${token}`;
    expect(Number(rawHits[0]!.n)).toBe(0);
  });

  it("starts a working session right after registration", async () => {
    const res = await register(uniqueEmail("auto"));
    expect((await send("get", "/auth/me", { cookie: tokenFrom(res) })).status).toBe(200);
  });

  // ---- 2. duplicates ----
  it("rejects duplicate emails (any case/spacing) with 409 and creates no second user", async () => {
    const email = uniqueEmail("dup");
    expect((await register(email)).status).toBe(201);
    const again = await register(`  ${email.toUpperCase().replace(DOMAIN.toUpperCase(), DOMAIN)}  `);
    expect(again.status).toBe(409);
    expect(again.body.error.code).toBe("EMAIL_ALREADY_REGISTERED");
    expect(await prisma.user.count({ where: { email } })).toBe(1);
  });

  it("handles two simultaneous registrations of one email: exactly one wins", async () => {
    const email = uniqueEmail("race");
    const [a, b] = await Promise.all([register(email), register(email)]);
    expect([a.status, b.status].sort()).toEqual([201, 409]);
    expect(await prisma.user.count({ where: { email } })).toBe(1);
  });

  // ---- 3. invalid data ----
  it("rejects invalid registration data (and stores nothing)", async () => {
    const before = await prisma.user.count({ where: { email: { endsWith: DOMAIN } } });
    const res = await register("not-an-email", { password: "short" });
    expect(res.status).toBe(400);
    expect(res.body.error.code).toBe("VALIDATION_ERROR");
    expect(await prisma.user.count({ where: { email: { endsWith: DOMAIN } } })).toBe(before);
  });

  // ---- 4/5. login ----
  it("logs in with correct credentials (email case-insensitive) and creates a new session", async () => {
    const email = uniqueEmail("login");
    await registerCustomer({ name: "Login Person", email, password: PASSWORD });
    const res = await login(email.toUpperCase().replace(DOMAIN.toUpperCase(), DOMAIN));
    expect(res.status).toBe(200);
    expect(res.body.data.customer.name).toBe("Login Person");
    const me = await send("get", "/auth/me", { cookie: tokenFrom(res) });
    expect(me.body.data.customer.email).toBe(email);
  });

  it("answers wrong password and unknown email identically", async () => {
    const { email } = await customer("wrongpw");
    const wrong = await login(email, "definitely-the-wrong-one");
    const unknown = await login(uniqueEmail("ghost"), "definitely-the-wrong-one");
    expect(wrong.status).toBe(401);
    expect(unknown.status).toBe(401);
    expect(wrong.body).toEqual(unknown.body);
    expect(wrong.body.error.message).toBe("Invalid email or password");
    expect(cookieHeaders(wrong)).toHaveLength(0);
  });

  // ---- 6. rate limiting ----
  it("rate-limits repeated failed logins for one email (6th attempt gets 429), then still allows other emails", async () => {
    const { email } = await customer("limited");
    for (let i = 0; i < 5; i++) expect((await login(email, "wrong-password-xyz")).status).toBe(401);
    const blocked = await login(email, "wrong-password-xyz");
    expect(blocked.status).toBe(429);
    expect(blocked.body.error.code).toBe("RATE_LIMITED");
    // even the right password is refused during the lockout window
    expect((await login(email)).status).toBe(429);
    const other = await customer("unlimited");
    expect((await login(other.email)).status).toBe(200);
  });

  // ---- 7/8. /me ----
  it("returns the profile only to authenticated customers", async () => {
    const { token, email, id } = await customer("me");
    const ok = await send("get", "/auth/me", { cookie: token });
    expect(ok.status).toBe(200);
    expect(ok.body).toEqual({ success: true, data: { customer: { id, name: "Test Customer", email } } });
    expect(ok.headers["cache-control"]).toBe("no-store");

    expect((await send("get", "/auth/me")).status).toBe(401);
    expect((await send("get", "/auth/me", { cookie: "garbage" })).status).toBe(401);
    expect((await send("get", "/auth/me", { cookie: id })).status).toBe(401); // user id is not a credential
  });

  // ---- 13. expired / invalid sessions ----
  it("rejects expired, revoked and unknown session tokens", async () => {
    const { token, id } = await customer("expiry");
    expect((await send("get", "/auth/me", { cookie: token })).status).toBe(200);

    await prisma.session.updateMany({ where: { tokenHash: sha256(token) }, data: { expiresAt: new Date(Date.now() - 1000) } });
    const expired = await send("get", "/auth/me", { cookie: token });
    expect(expired.status).toBe(401);
    expect(cookieHeaders(expired)[0]).toMatch(/Expires=Thu, 01 Jan 1970/); // stale cookie is cleared

    await prisma.session.updateMany({ where: { tokenHash: sha256(token) }, data: { expiresAt: new Date(Date.now() + 60_000), revokedAt: new Date() } });
    expect((await send("get", "/auth/me", { cookie: token })).status).toBe(401);

    expect((await send("get", "/auth/me", { cookie: "A".repeat(43) })).status).toBe(401);
    expect(id).toBeTruthy();
  });

  it("deletes a customer's expired sessions the next time they log in", async () => {
    const { email, token, id } = await customer("cleanup");
    await prisma.session.updateMany({ where: { tokenHash: sha256(token) }, data: { expiresAt: new Date(Date.now() - 1000) } });
    await login(email);
    expect(await prisma.session.count({ where: { userId: id, expiresAt: { lt: new Date() } } })).toBe(0);
  });

  // ---- 9. profile update ----
  it("updates the display name but never the email or role", async () => {
    const { token, email, id } = await customer("patch");
    const ok = await send("patch", "/auth/me", { cookie: token, body: { name: "  Renamed Person " } });
    expect(ok.status).toBe(200);
    expect(ok.body.data.customer).toEqual({ id, name: "Renamed Person", email });
    expect((await prisma.user.findUniqueOrThrow({ where: { id } })).name).toBe("Renamed Person");

    for (const body of [{ email: uniqueEmail("steal") }, { role: "ADMIN" }, { name: "x", role: "ADMIN" }, { name: "" }]) {
      expect((await send("patch", "/auth/me", { cookie: token, body })).status, JSON.stringify(body)).toBe(400);
    }
    const row = await prisma.user.findUniqueOrThrow({ where: { id } });
    expect(row.email).toBe(email);
    expect(row.role).toBe("CUSTOMER");
    expect((await send("patch", "/auth/me", { body: { name: "No Session" } })).status).toBe(401);
  });

  // ---- 10/11/14. change password ----
  it("changes the password, revokes every session, and requires a new login", async () => {
    const { email, token: t1, id } = await customer("chpw");
    const t2 = tokenFrom(await login(email)); // a second device
    const other = await customer("chpw-other");

    const wrong = await send("post", "/auth/change-password", { cookie: t1, body: { currentPassword: "not-my-password", newPassword: NEW_PASSWORD } });
    expect(wrong.status).toBe(400);
    expect(wrong.body.error.code).toBe("INVALID_CURRENT_PASSWORD");
    expect((await send("get", "/auth/me", { cookie: t1 })).status).toBe(200); // still logged in after a failed attempt

    const weak = await send("post", "/auth/change-password", { cookie: t1, body: { currentPassword: PASSWORD, newPassword: "short" } });
    expect(weak.status).toBe(400);
    const same = await send("post", "/auth/change-password", { cookie: t1, body: { currentPassword: PASSWORD, newPassword: PASSWORD } });
    expect(same.status).toBe(400);

    const before = (await prisma.user.findUniqueOrThrow({ where: { id } })).passwordHash;
    const ok = await send("post", "/auth/change-password", { cookie: t1, body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD } });
    expect(ok.status).toBe(200);
    expect(cookieHeaders(ok)[0]).toMatch(/Expires=Thu, 01 Jan 1970/);

    const after = (await prisma.user.findUniqueOrThrow({ where: { id } })).passwordHash;
    expect(after).not.toBe(before);
    expect(after).toMatch(/^\$argon2id\$/);

    // every old session is dead
    expect((await send("get", "/auth/me", { cookie: t1 })).status).toBe(401);
    expect((await send("get", "/auth/me", { cookie: t2 })).status).toBe(401);
    expect(await prisma.session.count({ where: { userId: id, revokedAt: null } })).toBe(0);
    // another customer is unaffected
    expect((await send("get", "/auth/me", { cookie: other.token })).status).toBe(200);

    expect((await login(email, PASSWORD)).status).toBe(401); // old password no longer works
    const fresh = await login(email, NEW_PASSWORD);
    expect(fresh.status).toBe(200);
    expect((await send("get", "/auth/me", { cookie: tokenFrom(fresh) })).status).toBe(200);
  });

  it("requires authentication to change a password", async () => {
    const res = await send("post", "/auth/change-password", { body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD } });
    expect(res.status).toBe(401);
  });

  // ---- 12. logout ----
  it("logout revokes only the current session, clears the cookie, and is repeatable", async () => {
    const { email, token: t1, id } = await customer("logout");
    const t2 = tokenFrom(await login(email));
    const other = await customer("logout-other");

    const out = await send("post", "/auth/logout", { cookie: t1 });
    expect(out.status).toBe(200);
    expect(cookieHeaders(out)[0]).toMatch(/Expires=Thu, 01 Jan 1970/);
    expect((await send("get", "/auth/me", { cookie: t1 })).status).toBe(401);
    expect((await prisma.session.findUniqueOrThrow({ where: { tokenHash: sha256(t1) } })).revokedAt).not.toBeNull();

    expect((await send("post", "/auth/logout", { cookie: t1 })).status).toBe(200); // again
    expect((await send("post", "/auth/logout")).status).toBe(200); // never logged in
    expect((await send("get", "/auth/me", { cookie: t2 })).status).toBe(200); // other device of same user
    expect((await send("get", "/auth/me", { cookie: other.token })).status).toBe(200); // other customer
    // customer() = registration session + login session (t1, now revoked); plus the second device (t2)
    expect(await prisma.session.count({ where: { userId: id, revokedAt: null } })).toBe(2);
    expect(await prisma.session.count({ where: { userId: id, revokedAt: { not: null } } })).toBe(1);
  });

  // ---- 15. privilege escalation ----
  it("cannot create or become an ADMIN through any endpoint", async () => {
    const email = uniqueEmail("admin");
    // (kept to 2 HTTP registrations: the register endpoint is rate limited to 10/hour per IP;
    //  the other forged-field variants are covered by the unit tests)
    for (const body of [{ role: "ADMIN" }, { isAdmin: true }]) {
      const res = await register(email, body);
      expect(res.status, JSON.stringify(body)).toBe(400);
    }
    expect(await prisma.user.count({ where: { email } })).toBe(0);

    const { token, id } = await customer("escalate");
    expect((await send("patch", "/auth/me", { cookie: token, body: { role: "ADMIN" } })).status).toBe(400);
    expect((await send("post", "/auth/login", { body: { email: uniqueEmail("x"), password: "x", role: "ADMIN" } })).status).toBe(400);
    expect((await prisma.user.findUniqueOrThrow({ where: { id } })).role).toBe("CUSTOMER");
    expect(await prisma.user.count({ where: { email: { endsWith: DOMAIN }, role: "ADMIN" } })).toBe(0);
  });

  it("ignores identity hints from the client: only the cookie decides who you are", async () => {
    const a = await customer("who-a");
    const b = await customer("who-b");
    const res = await request(app).get("/api/v1/auth/me").set("Cookie", `zeus_session=${a.token}`).set("X-User-Id", b.id).set("X-Customer-Email", b.email);
    track(res);
    expect(res.body.data.customer.id).toBe(a.id);
  });

  // ---- 16. CSRF and cookie behaviour ----
  it("blocks state-changing requests from other origins without affecting the session", async () => {
    const { token } = await customer("csrf");
    const evil = await send("post", "/auth/logout", { cookie: token, origin: "https://evil.example" });
    expect(evil.status).toBe(403);
    const noOrigin = await send("post", "/auth/logout", { cookie: token, origin: null });
    expect(noOrigin.status).toBe(403);
    const patch = await send("patch", "/auth/me", { cookie: token, origin: "https://evil.example", body: { name: "Hacked" } });
    expect(patch.status).toBe(403);
    const pw = await send("post", "/auth/change-password", { cookie: token, origin: "https://evil.example", body: { currentPassword: PASSWORD, newPassword: NEW_PASSWORD } });
    expect(pw.status).toBe(403);
    const me = await send("get", "/auth/me", { cookie: token });
    expect(me.status).toBe(200);
    expect(me.body.data.customer.name).toBe("Test Customer");
  });

  it("only reflects the configured frontend origin in CORS, with credentials", async () => {
    const ok = await request(app).options("/api/v1/auth/login").set("Origin", ORIGIN).set("Access-Control-Request-Method", "POST");
    expect(ok.headers["access-control-allow-origin"]).toBe(ORIGIN);
    expect(ok.headers["access-control-allow-credentials"]).toBe("true");
    const bad = await request(app).options("/api/v1/auth/login").set("Origin", "https://evil.example").set("Access-Control-Request-Method", "POST");
    expect(bad.headers["access-control-allow-origin"]).toBeUndefined();
  });

  // ---- secrets never leak, catalogue untouched ----
  it("never exposed a password, password hash, token hash or session token in any response body", () => {
    expect(seenBodies.length).toBeGreaterThan(30);
    expect(issuedTokens.length).toBeGreaterThan(10);
    const all = seenBodies.join("\n");
    expect(all).not.toMatch(/argon2|passwordHash|tokenHash/i);
    expect(all).not.toContain(PASSWORD);
    expect(all).not.toContain(NEW_PASSWORD);
    for (const t of issuedTokens) {
      expect(all).not.toContain(t);
      expect(all).not.toContain(sha256(t));
    }
  });

  it("left the product catalogue untouched", async () => {
    expect(await prisma.product.count()).toBe(productCountBefore);
  });
});
