import path from "node:path";
import { PrismaClient } from "@prisma/client";

const globalForPrisma = globalThis as unknown as {
  prisma?: PrismaClient;
};

function ensureDatabaseUrl() {
  if (process.env.DATABASE_URL) {
    return;
  }

  const cwd = process.cwd();
  const isAdminApp = cwd.replaceAll("\\", "/").endsWith("/apps/admin");
  const databasePath = path.resolve(cwd, isAdminApp ? "../../prisma/dev.db" : "prisma/dev.db").replaceAll("\\", "/");
  process.env.DATABASE_URL = `file:${databasePath}`;
}

ensureDatabaseUrl();

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  });

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma;
}
