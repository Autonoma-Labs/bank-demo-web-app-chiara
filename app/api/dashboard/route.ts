import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { format } from "date-fns"

import { getSql } from "@/lib/db"
import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function GET() {
  const cookieStore = await cookies()
  const token = cookieStore.get(SESSION_COOKIE)?.value
  const session = token ? await verifySessionToken(token) : null
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
  }

  try {
    const sql = getSql()
    const userId = session.userId

    const [users, accounts, cards, transactions] = await Promise.all([
      sql`SELECT id, email, name, avatar_initials FROM users WHERE id = ${userId} LIMIT 1`,
      sql`SELECT type, balance FROM accounts WHERE user_id = ${userId}`,
      sql`SELECT type, status FROM cards WHERE user_id = ${userId}`,
      sql`SELECT name, occurred_at, amount, type FROM transactions
          WHERE user_id = ${userId} ORDER BY occurred_at DESC`,
    ])

    const user = users[0]
    const checkingBalance = Number(accounts.find((a) => a.type === "checking")?.balance ?? 0)
    const savingsBalance = Number(accounts.find((a) => a.type === "savings")?.balance ?? 0)
    const activeCards = cards.filter((c) => c.status === "active").length
    const pendingCards = cards.filter((c) => c.status === "pending").length

    return NextResponse.json({
      user: {
        name: user?.name ?? session.name,
        email: user?.email ?? session.email,
        initials: user?.avatar_initials ?? "AB",
      },
      checkingBalance,
      savingsBalance,
      activeCards,
      pendingCards,
      transactions: transactions.map((t) => {
        // Format using the stored UTC wall-clock time, independent of the
        // server's local timezone (so Vercel's UTC and local dev agree).
        const d = new Date(t.occurred_at as string)
        const utc = new Date(d.getTime() + d.getTimezoneOffset() * 60000)
        return {
          name: t.name as string,
          date: format(utc, "MMM d, yyyy 'at' h:mm a"),
          amount: Number(t.amount),
          type: t.type as "credit" | "debit" | "transfer",
        }
      }),
    })
  } catch (err) {
    console.error("dashboard fetch failed:", err)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
