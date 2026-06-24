import { NextResponse } from "next/server"

import { prisma } from "@/lib/prisma"
import { DEMO_PASSWORD, seedDemoData } from "@/lib/seed"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/**
 * Seeds the demo data over HTTP. Idempotent: it can be hit repeatedly without
 * duplicating rows. Shares its logic with the `prisma db seed` CLI entrypoint
 * (`prisma/seed.ts`) via `lib/seed.ts`.
 *
 * The schema itself is managed by `prisma db push` / migrations (run from the
 * deploy hook). This endpoint only populates demo data.
 *
 * Run once after deploy:  curl -X POST https://<your-app>/api/init
 * Locally:                curl -X POST http://localhost:3000/api/init
 *
 * If SEED_SECRET is set, the request must include ?secret=<SEED_SECRET>.
 */
async function handle(request: Request) {
  const seedSecret = process.env.SEED_SECRET
  if (seedSecret) {
    const url = new URL(request.url)
    if (url.searchParams.get("secret") !== seedSecret) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 })
    }
  }
  try {
    const result = await seedDemoData(prisma)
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
