import bcrypt from "bcryptjs"
import type { PrismaClient } from "@prisma/client"

// Seeded demo credentials. Override the password via SEED_PASSWORD if desired.
export const DEMO_EMAIL = "demo@autonoma.app"
export const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "autonoma123"

/**
 * Seeds the demo data. Idempotent: it can be run repeatedly without
 * duplicating rows, so it's safe both from the CLI (`prisma db seed`) and the
 * `/api/init` HTTP endpoint.
 */
export async function seedDemoData(prisma: PrismaClient) {
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)

  // Seed demo user (upsert keeps the password in sync on re-runs).
  const user = await prisma.user.upsert({
    where: { email: DEMO_EMAIL },
    update: { passwordHash },
    create: {
      email: DEMO_EMAIL,
      passwordHash,
      name: "Autonoma Private",
      avatarInitials: "AB",
    },
    select: { id: true },
  })
  const userId = user.id

  // Seed accounts (idempotent on the userId+type unique constraint).
  await Promise.all(
    [
      { type: "checking", balance: 24231.89 },
      { type: "savings", balance: 85124.42 },
    ].map((a) =>
      prisma.account.upsert({
        where: { userId_type: { userId, type: a.type } },
        update: {},
        create: { userId, type: a.type, balance: a.balance },
      }),
    ),
  )

  // Seed cards and transactions only if none exist yet for this user.
  if ((await prisma.card.count({ where: { userId } })) === 0) {
    await prisma.card.createMany({
      data: [
        { userId, name: "Operations Virtual", type: "Virtual", status: "active" },
        { userId, name: "Marketing Virtual", type: "Virtual", status: "active" },
        { userId, name: "Travel Virtual", type: "Virtual", status: "active" },
        { userId, name: "Executive Physical", type: "Physical", status: "pending" },
      ],
    })
  }

  if ((await prisma.transaction.count({ where: { userId } })) === 0) {
    await prisma.transaction.createMany({
      data: [
        { userId, name: "AWS Cloud Services", occurredAt: new Date("2023-04-24T13:30:00Z"), amount: 350, type: "debit" },
        { userId, name: "GitHub Pro", occurredAt: new Date("2023-04-22T11:45:00Z"), amount: 12, type: "debit" },
        { userId, name: "Investor Deposit", occurredAt: new Date("2023-04-20T09:00:00Z"), amount: 50000, type: "credit" },
        { userId, name: "Stripe Payment", occurredAt: new Date("2023-04-18T15:15:00Z"), amount: 2500, type: "credit" },
        { userId, name: "Google Suite", occurredAt: new Date("2023-04-15T10:30:00Z"), amount: 75, type: "debit" },
      ],
    })
  }

  return { userId, email: DEMO_EMAIL, password: DEMO_PASSWORD }
}
