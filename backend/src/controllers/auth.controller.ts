import type { RequestHandler } from "express";
import {
  changePasswordSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "../validation/auth.validation";
import * as authService from "../services/auth.service";
import { clearSessionCookie, readSessionCookie, setSessionCookie } from "../utils/cookies";
import { getAuth } from "../middleware/requireAuth";

export const register: RequestHandler = async (req, res) => {
  const input = registerSchema.parse(req.body);
  const { customer, sessionToken } = await authService.registerCustomer(input);
  setSessionCookie(res, sessionToken);
  res.status(201).json({ success: true, data: { customer } });
};

export const login: RequestHandler = async (req, res) => {
  const input = loginSchema.parse(req.body);
  const { customer, sessionToken } = await authService.loginCustomer(input);
  setSessionCookie(res, sessionToken);
  res.json({ success: true, data: { customer } });
};

export const logout: RequestHandler = async (req, res) => {
  const token = readSessionCookie(req.headers.cookie);
  if (token) await authService.logoutSession(token);
  clearSessionCookie(res);
  res.json({ success: true, data: { loggedOut: true } });
};

export const me: RequestHandler = (_req, res) => {
  res.json({ success: true, data: { customer: getAuth(res).customer } });
};

export const updateMe: RequestHandler = async (req, res) => {
  const { name } = updateProfileSchema.parse(req.body);
  const customer = await authService.updateCustomerName(getAuth(res).userId, name);
  res.json({ success: true, data: { customer } });
};

export const changePassword: RequestHandler = async (req, res) => {
  const { currentPassword, newPassword } = changePasswordSchema.parse(req.body);
  await authService.changeCustomerPassword(getAuth(res).userId, currentPassword, newPassword);
  clearSessionCookie(res); // every session was revoked, including this one
  res.json({ success: true, data: { message: "Password changed. Please log in again." } });
};
