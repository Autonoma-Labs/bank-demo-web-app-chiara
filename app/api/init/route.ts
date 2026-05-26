import { NextResponse } from "next/server"
import bcrypt from "bcryptjs"

import { getSql } from "@/lib/db"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

// Seeded demo credentials. Override the password via SEED_PASSWORD if desired.
const DEMO_EMAIL = "demo@autonoma.app"
const DEMO_PASSWORD = process.env.SEED_PASSWORD ?? "autonoma123"

/**
 * Creates the schema (if needed) and seeds the demo data. Idempotent: it can
 * be hit repeatedly without duplicating rows.
 *
 * Run once after deploy:  curl -X POST https://<your-app>/api/init
 * Locally:                curl -X POST http://localhost:3000/api/init
 *
 * If SEED_SECRET is set, the request must include ?secret=<SEED_SECRET>.
 */
async function initAndSeed() {
  const sql = getSql()

  await sql`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      name TEXT NOT NULL,
      avatar_initials TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT now()
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS accounts (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      type TEXT NOT NULL CHECK (type IN ('checking','savings')),
      balance NUMERIC(14,2) NOT NULL DEFAULT 0,
      UNIQUE (user_id, type)
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS cards (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('Virtual','Physical')),
      status TEXT NOT NULL CHECK (status IN ('active','pending'))
    )
  `
  await sql`
    CREATE TABLE IF NOT EXISTS transactions (
      id SERIAL PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      occurred_at TIMESTAMPTZ NOT NULL,
      amount NUMERIC(14,2) NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('credit','debit','transfer'))
    )
  `

  // Seed demo user
  const passwordHash = await bcrypt.hash(DEMO_PASSWORD, 10)
  const users = await sql`
    INSERT INTO users (email, password_hash, name, avatar_initials)
    VALUES (${DEMO_EMAIL}, ${passwordHash}, 'Autonoma Private', 'AB')
    ON CONFLICT (email) DO UPDATE SET password_hash = EXCLUDED.password_hash
    RETURNING id
  `
  const userId = users[0].id as number

  // Seed accounts (idempotent on user_id+type)
  await sql`
    INSERT INTO accounts (user_id, type, balance) VALUES
      (${userId}, 'checking', 24231.89),
      (${userId}, 'savings', 85124.42)
    ON CONFLICT (user_id, type) DO NOTHING
  `

  // Seed cards and transactions only if none exist yet for this user
  const existingCards = await sql`SELECT count(*)::int AS n FROM cards WHERE user_id = ${userId}`
  if (existingCards[0].n === 0) {
    await sql`
      INSERT INTO cards (user_id, name, type, status) VALUES
        (${userId}, 'Operations Virtual', 'Virtual', 'active'),
        (${userId}, 'Marketing Virtual', 'Virtual', 'active'),
        (${userId}, 'Travel Virtual', 'Virtual', 'active'),
        (${userId}, 'Executive Physical', 'Physical', 'pending')
    `
  }

  const existingTx = await sql`SELECT count(*)::int AS n FROM transactions WHERE user_id = ${userId}`
  if (existingTx[0].n === 0) {
    await sql`
      INSERT INTO transactions (user_id, name, occurred_at, amount, type) VALUES
        (${userId}, 'AWS Cloud Services', '2023-04-24 13:30:00+00', 350, 'debit'),
        (${userId}, 'GitHub Pro',          '2023-04-22 11:45:00+00', 12, 'debit'),
        (${userId}, 'Investor Deposit',    '2023-04-20 09:00:00+00', 50000, 'credit'),
        (${userId}, 'Stripe Payment',      '2023-04-18 15:15:00+00', 2500, 'credit'),
        (${userId}, 'Google Suite',        '2023-04-15 10:30:00+00', 75, 'debit')
    `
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
    const result = await initAndSeed()
    return NextResponse.json({
      ok: true,
      message: "Schema created and demo data seeded.",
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
