import type { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { prisma } from "../config/prisma";
import { AppError } from "./error-handler";

export const ADMIN_COOKIE_NAME = "alamine_admin_token";

interface JwtPayload {
  sub: string;
  role: "ADMIN";
}

export interface AuthenticatedRequest extends Request {
  adminUser?: {
    id: string;
    email: string;
    fullName: string;
    role: "ADMIN";
  };
}

export async function requireAdmin(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const token = req.cookies?.[ADMIN_COOKIE_NAME] as string | undefined;
    if (!token) {
      throw new AppError(401, "UNAUTHORIZED", "Authentification requise.");
    }

    let decoded: JwtPayload;
    try {
      decoded = jwt.verify(token, env.JWT_SECRET) as JwtPayload;
    } catch {
      throw new AppError(401, "INVALID_TOKEN", "Session expirée ou invalide.");
    }

    const user = await prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, email: true, fullName: true, role: true },
    });

    if (!user || user.role !== "ADMIN") {
      throw new AppError(403, "FORBIDDEN", "Accès administrateur requis.");
    }

    req.adminUser = user;
    next();
  } catch (err) {
    next(err);
  }
}
