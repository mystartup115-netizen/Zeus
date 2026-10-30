import { describe, expect, it } from "vitest";
import { hashPassword, needsRehash, verifyPassword } from "../../src/utils/password";
import { generateSessionToken, hashSessionToken, isWellFormedSessionToken } from "../../src/utils/sessionToken";
import { readCookie } from "../../src/utils/cookies";

describe("password hashing (Argon2id)", () => {
  it("produces an argon2id hash with the documented parameters, never the plaintext", async () => {
    const hash = await hashPassword("a-long-test-password");
    expect(hash).toMatch(/^\$argon2id\$v=19\$m=47104,p=1,t=1\$/);
    expect(hash).not.toContain("a-long-test-password");
    expect(needsRehash(hash)).toBe(false);
  });

  it("verifies correct passwords and rejects wrong ones", async () => {
    const hash = await hashPassword("a-long-test-password");
    expect(await verifyPassword(hash, "a-long-test-password")).toBe(true);
    expect(await verifyPassword(hash, "a-long-test-passworD")).toBe(false);
  });

  it("uses a random salt: same password, different hashes", async () => {
    expect(await hashPassword("same-password-123")).not.toBe(await hashPassword("same-password-123"));
  });

  it("treats malformed stored hashes as a failed login instead of crashing", async () => {
    expect(await verifyPassword("not-a-hash", "whatever")).toBe(false);
    expect(await verifyPassword("", "whatever")).toBe(false);
  });

  it("flags hashes made with weaker parameters for rehashing", () => {
    expect(needsRehash("$argon2id$v=19$m=4096,t=1,p=1$c29tZXNhbHRzb21lc2FsdA$aGFzaGhhc2hoYXNoaGFzaGhhc2hoYXNoaGFzaGhhc2g")).toBe(true);
  });
});

describe("session tokens", () => {
  it("are 256-bit URL-safe random strings and never repeat", () => {
    const tokens = new Set(Array.from({ length: 200 }, generateSessionToken));
    expect(tokens.size).toBe(200);
    for (const t of tokens) expect(isWellFormedSessionToken(t)).toBe(true);
  });

  it("are stored as a SHA-256 hash that differs from the token", () => {
    const token = generateSessionToken();
    const hash = hashSessionToken(token);
    expect(hash).toMatch(/^[0-9a-f]{64}$/);
    expect(hash).not.toBe(token);
    expect(hashSessionToken(token)).toBe(hash);
  });

  it("rejects malformed tokens before any database lookup", () => {
    for (const bad of ["", "short", "x".repeat(44), `${"a".repeat(42)}!`, "' OR 1=1 --"]) {
      expect(isWellFormedSessionToken(bad)).toBe(false);
    }
  });
});

describe("readCookie", () => {
  it("finds a cookie among several", () => {
    expect(readCookie("a=1; zeus_session=abc; b=2", "zeus_session")).toBe("abc");
  });
  it("returns undefined when absent or header missing", () => {
    expect(readCookie("a=1", "zeus_session")).toBeUndefined();
    expect(readCookie(undefined, "zeus_session")).toBeUndefined();
  });
  it("does not match cookies whose name merely ends with the name", () => {
    expect(readCookie("evil_zeus_session=bad", "zeus_session")).toBeUndefined();
  });
  it("survives malformed percent-encoding", () => {
    expect(readCookie("zeus_session=%E0%A4%A", "zeus_session")).toBe("%E0%A4%A");
  });
});
