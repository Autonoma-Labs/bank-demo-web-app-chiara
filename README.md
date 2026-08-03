# Autonoma Bank Demo WebApp

Happily built with v0 :).
Autonoma AI.

> Every PR gets an ephemeral preview environment via Autonoma PreviewKit.

## Database & Auth Setup

The dashboard reads its data (accounts, cards, transactions, user) from a
[Neon](https://neon.tech) Postgres database via [Prisma](https://www.prisma.io)
and is protected by a simple email/password login. Neon is just the database —
Prisma is the data-access layer (`prisma/schema.prisma` + `lib/prisma.ts`),
connecting directly through `DATABASE_URL`.

### Environment variables

Copy `.env.example` to `.env.local` and fill in:

- `DATABASE_URL` — Neon/Postgres connection string (used by Prisma).
- `SESSION_SECRET` — long random string for signing session cookies
  (`openssl rand -base64 32`).

### Local development

```bash
pnpm install                 # also runs `prisma generate`
cp .env.example .env.local   # then edit values
pnpm db:push                 # sync the schema to your database (one time)
pnpm dev
# Seed the demo user/data (one time):
curl -X POST http://localhost:3000/api/init
```

Prisma helper scripts: `pnpm db:push` (sync schema), `pnpm db:migrate`
(create/apply a migration), `pnpm db:studio` (browse data).

Then sign in at `/login` with:

- **Email:** `demo@autonoma.app`
- **Password:** `autonoma123`

### Deploying to Vercel

1. Import the project on Vercel and add the **Neon** integration from the
   Storage tab — this sets `DATABASE_URL` automatically.
2. Add a `SESSION_SECRET` environment variable.
3. Sync the schema once (locally against the production `DATABASE_URL`, or via
   a deploy step): `pnpm db:push`. The `build` script runs `prisma generate`.
4. Deploy, then seed once: `curl -X POST https://<your-app>.vercel.app/api/init`.

`/api/init` is idempotent and can be re-run safely. Set `SEED_SECRET` to require
`?secret=<value>` before it will run.

### Data model

| Table          | Purpose                                              |
| -------------- | ---------------------------------------------------- |
| `users`        | Login credentials + profile (name, avatar initials). |
| `accounts`     | One `checking` and one `savings` row per user.        |
| `cards`        | Virtual/Physical cards with `active`/`pending` status.|
| `transactions` | Recent activity (`credit` / `debit` / `transfer`).    |

> Note: this is reads-only — Add Funds / Send Money / Create Card update the UI
> in the current session but are not persisted back to the database.
