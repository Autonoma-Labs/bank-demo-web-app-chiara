import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { format } from "date-fns"

import { prisma } from "@/lib/prisma"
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
    const userId = session.userId

    const [user, accounts, cards, transactions] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { email: true, name: true, avatarInitials: true },
      }),
      prisma.account.findMany({
        where: { userId },
        select: { type: true, balance: true },
      }),
      prisma.card.findMany({
        where: { userId },
        select: { type: true, status: true },
      }),
      prisma.transaction.findMany({
        where: { userId },
        select: { name: true, occurredAt: true, amount: true, type: true },
        orderBy: { occurredAt: "desc" },
      }),
    ])

    const checkingBalance = Number(accounts.find((a) => a.type === "checking")?.balance ?? 0)
    const savingsBalance = Number(accounts.find((a) => a.type === "savings")?.balance ?? 0)
    const activeCards = cards.filter((c) => c.status === "active").length
    const pendingCards = cards.filter((c) => c.status === "pending").length

    return NextResponse.json({
      user: {
        name: user?.name ?? session.name,
        email: user?.email ?? session.email,
        initials: user?.avatarInitials ?? "AB",
      },
      checkingBalance,
      savingsBalance,
      activeCards,
      pendingCards,
      transactions: transactions.map((t) => {
        // Format using the stored UTC wall-clock time, independent of the
        // server's local timezone (so Vercel's UTC and local dev agree).
        const d = t.occurredAt
        const utc = new Date(d.getTime() + d.getTimezoneOffset() * 60000)
        return {
          name: t.name,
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
