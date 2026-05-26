import { neon, type NeonQueryFunction } from "@neondatabase/serverless"

/**
 * Neon serverless SQL client.
 *
 * On Vercel, the Neon integration provides DATABASE_URL automatically.
 * Locally, set it in .env.local (see .env.example).
 *
 * The client is created lazily so that `next build` does not require a
 * database connection to be configured.
 */
let _sql: NeonQueryFunction<false, false> | null = null

export function getSql(): NeonQueryFunction<false, false> {
  if (_sql) return _sql
  const url = process.env.DATABASE_URL
  if (!url) {
    throw new Error("DATABASE_URL is not set. Add it to .env.local or your Vercel project.")
  }
  _sql = neon(url)
  return _sql
}

// ---- Data models (mirror what the dashboard renders) ----

export interface User {
  id: number
  email: string
  name: string
  avatar_initials: string
}

export interface Account {
  id: number
  user_id: number
  type: "checking" | "savings"
  balance: number
}

export interface Card {
  id: number
  user_id: number
  name: string
  type: "Virtual" | "Physical"
  status: "active" | "pending"
}

export interface Transaction {
  id: number
  user_id: number
  name: string
  occurred_at: string
  amount: number
  type: "credit" | "debit" | "transfer"
}
