import { PrismaClient } from "@prisma/client"

/**
 * Prisma client singleton.
 *
 * Neon is just the Postgres database here — Prisma connects directly via
 * DATABASE_URL (no @neondatabase/serverless driver). In development we cache
 * the client on `globalThis` so Next.js hot-reloads don't open a new pool on
 * every change.
 */
const globalForPrisma = globalThis as unknown as { prisma?: PrismaClient }

export const prisma =
  globalForPrisma.prisma ??
  new PrismaClient({
    log: process.env.NODE_ENV === "development" ? ["error", "warn"] : ["error"],
  })

if (process.env.NODE_ENV !== "production") {
  globalForPrisma.prisma = prisma
}
