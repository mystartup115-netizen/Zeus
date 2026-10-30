import { prisma } from "../config/database";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";
import { hashPassword, needsRehash, verifyAgainstDummy, verifyPassword } from "../utils/password";
import { generateSessionToken, hashSessionToken, isWellFormedSessionToken } from "../utils/sessionToken";

export interface CustomerDTO {
  id: string;
  name: string;
  email: string;
}

export interface AuthContext {
  sessionId: string;
  userId: string;
  role: "CUSTOMER" | "ADMIN";
  customer: CustomerDTO;
}

const publicSelect = { id: true, name: true, email: true } as const;
const toCustomer = (u: CustomerDTO): CustomerDTO => ({ id: u.id, name: u.name, email: u.email });

function newSession() {
  const token = generateSessionToken();
  return { token, data: { tokenHash: hashSessionToken(token), expiresAt: new Date(Date.now() + env.session.ttlMs) } };
}

const invalidCredentials = () => new AppError(401, "Invalid email or password", "INVALID_CREDENTIALS");
const emailTaken = () => new AppError(409, "An account with this email already exists", "EMAIL_ALREADY_REGISTERED");
const isUniqueViolation = (e: unknown) => (e as { code?: string })?.code === "P2002";

export async function registerCustomer(input: { name: string; email: string; password: string }) {
  // Cheap pre-check so duplicates don't pay for hashing; the unique index below still decides races.
  if (await prisma.user.findUnique({ where: { email: input.email }, select: { id: true } })) throw emailTaken();

  const passwordHash = await hashPassword(input.password);
  const session = newSession();
  try {
    const user = await prisma.user.create({
      // role is set by the server, never by the request. Public registration can only create CUSTOMERs.
      data: { name: input.name, email: input.email, passwordHash, role: "CUSTOMER", sessions: { create: session.data } },
      select: publicSelect,
    });
    return { customer: toCustomer(user), sessionToken: session.token };
  } catch (err) {
    if (isUniqueViolation(err)) throw emailTaken();
    throw err;
  }
}

export async function loginCustomer(input: { email: string; password: string }) {
  const user = await prisma.user.findUnique({ where: { email: input.email } });
  if (!user) {
    await verifyAgainstDummy(input.password);
    throw invalidCredentials();
  }
  if (!(await verifyPassword(user.passwordHash, input.password))) throw invalidCredentials();

  if (needsRehash(user.passwordHash)) {
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(input.password) } });
  }

  // Housekeeping: drop this customer's expired sessions.
  await prisma.session.deleteMany({ where: { userId: user.id, expiresAt: { lt: new Date() } } });

  const session = newSession();
  await prisma.session.create({ data: { userId: user.id, ...session.data } });
  return { customer: toCustomer(user), sessionToken: session.token };
}

/** Resolves a raw cookie token to its customer, or null if unknown, expired or revoked. */
export async function getAuthContext(token: string): Promise<AuthContext | null> {
  if (!isWellFormedSessionToken(token)) return null;
  const session = await prisma.session.findFirst({
    where: { tokenHash: hashSessionToken(token), revokedAt: null, expiresAt: { gt: new Date() } },
    select: { id: true, user: { select: { ...publicSelect, role: true } } },
  });
  if (!session) return null;
  return { sessionId: session.id, userId: session.user.id, role: session.user.role, customer: toCustomer(session.user) };
}

/** Idempotent: unknown or already-revoked tokens are simply ignored. */
export async function logoutSession(token: string): Promise<void> {
  if (!isWellFormedSessionToken(token)) return;
  await prisma.session.updateMany({ where: { tokenHash: hashSessionToken(token), revokedAt: null }, data: { revokedAt: new Date() } });
}

export async function updateCustomerName(userId: string, name: string): Promise<CustomerDTO> {
  const user = await prisma.user.update({ where: { id: userId }, data: { name }, select: publicSelect });
  return toCustomer(user);
}

export async function changeCustomerPassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const user = await prisma.user.findUnique({ where: { id: userId }, select: { passwordHash: true } });
  if (!user || !(await verifyPassword(user.passwordHash, currentPassword))) {
    throw new AppError(400, "Current password is incorrect", "INVALID_CURRENT_PASSWORD");
  }
  const passwordHash = await hashPassword(newPassword);
  const now = new Date();
  // New hash and revocation of EVERY session (including this one) happen atomically.
  await prisma.$transaction([
    prisma.user.update({ where: { id: userId }, data: { passwordHash } }),
    prisma.session.updateMany({ where: { userId, revokedAt: null }, data: { revokedAt: now } }),
  ]);
}
