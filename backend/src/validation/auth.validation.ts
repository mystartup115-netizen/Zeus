import { z } from "zod";

// Emails are trimmed and lowercased, so "  Ana@Example.COM " and "ana@example.com" are the same account.
const email = z.string().trim().toLowerCase().pipe(z.email().max(254));

// No composition rules (NIST guidance): length matters most. Upper bound only protects the hasher.
const newPassword = z.string().min(10, "Password must be at least 10 characters").max(128, "Password must be at most 128 characters");

const name = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(80)
  .regex(/^[^\p{Cc}\p{Cf}]+$/u, "Name contains invalid characters");

// .strict(): unknown fields (e.g. "role": "ADMIN", "id") are rejected, never silently accepted.
export const registerSchema = z.object({ name, email, password: newPassword }).strict();

export const loginSchema = z.object({ email, password: z.string().min(1).max(128) }).strict();

export const updateProfileSchema = z.object({ name }).strict();

export const changePasswordSchema = z
  .object({ currentPassword: z.string().min(1).max(128), newPassword })
  .strict()
  .refine((v) => v.currentPassword !== v.newPassword, {
    message: "New password must be different from the current password",
    path: ["newPassword"],
  });
