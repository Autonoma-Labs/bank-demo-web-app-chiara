# Autonoma Bank Demo WebApp

Happily built with v0 :).
Autonoma AI.

## Database & Auth Setup

The dashboard reads its data (accounts, cards, transactions, user) from a
[Neon](https://neon.tech) Postgres database and is protected by a simple
email/password login.

### Environment variables

Copy `.env.example` to `.env.local` and fill in:

- `DATABASE_URL` — Neon connection string.
- `SESSION_SECRET` — long random string for signing session cookies
  (`openssl rand -base64 32`).

### Local development

```bash
pnpm install
cp .env.example .env.local   # then edit values
pnpm dev
# Create the schema + seed the demo user (one time):
curl -X POST http://localhost:3000/api/init
```

Then sign in at `/login` with:

- **Email:** `demo@autonoma.app`
- **Password:** `autonoma123`

### Deploying to Vercel

1. Import the project on Vercel and add the **Neon** integration from the
   Storage tab — this sets `DATABASE_URL` automatically.
2. Add a `SESSION_SECRET` environment variable.
3. Deploy, then seed once: `curl -X POST https://<your-app>.vercel.app/api/init`.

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
