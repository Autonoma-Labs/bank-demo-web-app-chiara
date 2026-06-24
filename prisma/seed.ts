import { PrismaClient } from "@prisma/client"

import { seedDemoData } from "../lib/seed"

/**
 * CLI seed entrypoint, run by `prisma db seed` (configured in package.json).
 *
 * Used by the preview/deploy hook after `prisma db push` so the database has
 * demo data without needing to hit the `/api/init` HTTP endpoint.
 */
const prisma = new PrismaClient()

seedDemoData(prisma)
  .then((r) => {
    console.log(`Seeded demo data for ${r.email} (login password: ${r.password})`)
  })
  .catch((err) => {
    console.error("Seed failed:", err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
