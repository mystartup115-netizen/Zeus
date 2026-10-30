import { Router } from "express";
import * as auth from "../controllers/auth.controller";
import { requireAuth } from "../middleware/requireAuth";
import { noStore } from "../middleware/noStore";
import { changePasswordLimiter, loginAccountLimiter, loginIpLimiter, registerLimiter } from "../middleware/authRateLimit";

export const authRouter = Router();

authRouter.use(noStore);

authRouter.post("/register", registerLimiter, auth.register);
authRouter.post("/login", loginIpLimiter, loginAccountLimiter, auth.login);
authRouter.post("/logout", auth.logout);
authRouter.get("/me", requireAuth, auth.me);
authRouter.patch("/me", requireAuth, auth.updateMe);
authRouter.post("/change-password", requireAuth, changePasswordLimiter, auth.changePassword);
