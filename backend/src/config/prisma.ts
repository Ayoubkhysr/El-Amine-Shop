import { PrismaClient } from "@prisma/client";
import { env } from "./env";

declare global {
  // eslint-disable-next-line no-var
  var __alaminePrisma: PrismaClient | undefined;
}

export const prisma =
  global.__alaminePrisma ??
  new PrismaClient({
    log: env.isProd ? ["error"] : ["warn", "error"],
  });

if (!env.isProd) {
  global.__alaminePrisma = prisma;
}
