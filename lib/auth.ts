import { SignJWT, jwtVerify } from "jose"

/**
 * Minimal session handling for the demo.
 *
 * A signed JWT is stored in an httpOnly cookie. Verification uses `jose`,
 * which runs in both the Node.js API routes and the Edge middleware.
 */

export const SESSION_COOKIE = "autonoma_session"
const MAX_AGE_SECONDS = 60 * 60 * 24 * 7 // 7 days

function getSecret() {
  const secret = process.env.SESSION_SECRET
  if (!secret) {
    throw new Error("SESSION_SECRET is not set. Add it to .env.local or your Vercel project.")
  }
  return new TextEncoder().encode(secret)
}

export interface SessionPayload {
  userId: number
  email: string
  name: string
}

export async function createSessionToken(payload: SessionPayload): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${MAX_AGE_SECONDS}s`)
    .sign(getSecret())
}

export async function verifySessionToken(token: string): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecret())
    return {
      userId: payload.userId as number,
      email: payload.email as string,
      name: payload.name as string,
    }
  } catch {
    return null
  }
}

export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: MAX_AGE_SECONDS,
}
