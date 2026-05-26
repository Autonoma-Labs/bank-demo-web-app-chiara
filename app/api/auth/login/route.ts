import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import bcrypt from "bcryptjs"

import { getSql } from "@/lib/db"
import { createSessionToken, SESSION_COOKIE, SESSION_COOKIE_OPTIONS } from "@/lib/auth"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

export async function POST(request: Request) {
  let email: string
  let password: string
  try {
    const body = await request.json()
    email = String(body.email ?? "").trim().toLowerCase()
    password = String(body.password ?? "")
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 })
  }

  if (!email || !password) {
    return NextResponse.json({ error: "Email and password are required" }, { status: 400 })
  }

  try {
    const sql = getSql()
    const rows = await sql`
      SELECT id, email, name, password_hash FROM users WHERE email = ${email} LIMIT 1
    `
    const user = rows[0]
    if (!user || !(await bcrypt.compare(password, user.password_hash as string))) {
      return NextResponse.json({ error: "Invalid email or password" }, { status: 401 })
    }

    const token = await createSessionToken({
      userId: user.id as number,
      email: user.email as string,
      name: user.name as string,
    })

    const cookieStore = await cookies()
    cookieStore.set(SESSION_COOKIE, token, SESSION_COOKIE_OPTIONS)

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error("login failed:", err)
    return NextResponse.json({ error: "Something went wrong" }, { status: 500 })
  }
}
