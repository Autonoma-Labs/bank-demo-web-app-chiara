import { NextResponse } from "next/server"
import type { NextRequest } from "next/server"

import { SESSION_COOKIE, verifySessionToken } from "@/lib/auth"

/**
 * Protects the dashboard. Unauthenticated visitors are redirected to /login;
 * authenticated visitors hitting /login are sent to the dashboard.
 */
export async function middleware(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE)?.value
  const session = token ? await verifySessionToken(token) : null

  const isLoginPage = request.nextUrl.pathname === "/login"

  if (!session && !isLoginPage) {
    const url = request.nextUrl.clone()
    url.pathname = "/login"
    return NextResponse.redirect(url)
  }

  if (session && isLoginPage) {
    const url = request.nextUrl.clone()
    url.pathname = "/"
    return NextResponse.redirect(url)
  }

  return NextResponse.next()
}

// Run on the dashboard and login page only; skip API routes, static assets, etc.
export const config = {
  matcher: ["/", "/login"],
}
