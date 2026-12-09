import { Router } from "express";
import bcrypt from "bcryptjs";
import jwt, { type SignOptions } from "jsonwebtoken";
import { z } from "zod";
import type { AdminUserDTO } from "@alamine/shared";
import { env } from "../../config/env";
import { prisma } from "../../config/prisma";
import { validate } from "../../middleware/validate";
import { loginRateLimiter } from "../../middleware/rate-limit";
import {
  ADMIN_COOKIE_NAME,
  requireAdmin,
  type AuthenticatedRequest,
} from "../../middleware/auth";
import { AppError } from "../../middleware/error-handler";

export const authRouter = Router();

const loginSchema = z.object({
  email: z.string().trim().email("Adresse email invalide."),
  password: z.string().min(6, "Mot de passe requis."),
});

authRouter.post(
  "/login",
  loginRateLimiter,
  validate({ body: loginSchema }),
  async (req, res, next) => {
    try {
      const { email, password } = req.body as z.infer<typeof loginSchema>;
      const normalizedEmail = email.toLowerCase();

      const user = await prisma.user.findUnique({
        where: { email: normalizedEmail },
      });

      if (!user || user.role !== "ADMIN") {
        throw new AppError(401, "INVALID_CREDENTIALS", "Email ou mot de passe incorrect.");
      }

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) {
        throw new AppError(401, "INVALID_CREDENTIALS", "Email ou mot de passe incorrect.");
      }

      const signOptions: SignOptions = {
        expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"],
      };
      const token = jwt.sign({ sub: user.id, role: user.role }, env.JWT_SECRET, signOptions);

      res.cookie(ADMIN_COOKIE_NAME, token, {
        httpOnly: true,
        secure: env.COOKIE_SECURE,
        sameSite: "lax",
        path: "/",
        maxAge: 24 * 60 * 60 * 1000,
      });

      const dto: AdminUserDTO = {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        role: user.role,
      };

      res.json({ success: true, data: dto });
    } catch (err) {
      next(err);
    }
  }
);

authRouter.post("/logout", (_req, res) => {
  res.clearCookie(ADMIN_COOKIE_NAME, {
    httpOnly: true,
    secure: env.COOKIE_SECURE,
    sameSite: "lax",
    path: "/",
  });
  res.json({ success: true, data: { loggedOut: true } });
});

authRouter.get("/me", requireAdmin, (req: AuthenticatedRequest, res) => {
  res.json({ success: true, data: req.adminUser });
});
