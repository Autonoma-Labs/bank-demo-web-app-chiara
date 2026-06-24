import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"

import { prisma } from "@/lib/prisma"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Seeded demo credentials. Override the password via SEED_PASSWORD if desired.
const DEMO_EMAIL = "demo@autonoma.app"
const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "autonoma123"

/**
 * Seeds the demo data. Idempotent: it can be hit repeatedly without
 * duplicating rows.
 *
 * The schema itself is managed by Prisma migrations (`prisma migrate deploy`,
 * run from the `build` script). This endpoint only populates demo data.
 *
 * Run once after deploy:  curl -X POST https://<your-app>/api/init
 * Locally:                curl -X POST http://localhost:3000/api/init
 *
 * If SEED_SECRET is set, the request must include ?secret=<SEED_SECRET>.
 */
async function seed() {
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

  return { userId, email: DEMO_EMAIL }
}

async function handle(request: Request) {
  const seedSecret = process.env.SEED_SECRET
  if (seedSecret) {
    const url = new URL(request.url)
    if (url.searchParams.get("secret") !== seedSecret) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
  }
  try {
    const result = await seed()
    return NextResponse.json({
      ok: true,
      message: "Demo data seeded.",
      login: { email: result.email, password: DEMO_PASSWORD },
    })
  } catch (err) {
    console.error("init failed:", err)
    return NextResponse.json({ ok: false, error: (err as Error).message }, { status: 500 })
  }
}

export async function POST(request: Request) {
  return handle(request)
}

// GET is allowed too for convenience when seeding from a browser.
export async function GET(request: Request) {
  return handle(request)
}
