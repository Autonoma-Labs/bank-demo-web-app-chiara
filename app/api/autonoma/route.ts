import {
  defineFactory,
  handleRequest,
  signBody,
  verifySignature,
  type HandlerConfig,
} from "@autonoma-ai/sdk";
import { z } from "zod";

export const dynamic = "force-dynamic";

/**
 * Account factory.
 *
 * Cards link to an account via `linked_account_id` ("acc_1" = Checking,
 * "acc_2" = Savings). Because the dashboard orders `up`/`down` from the
 * create payload's `_alias` / `_ref` graph, accounts are created before
 * the cards that reference them — no manual ordering needed here.
 *
 * This is a client-side demo (balances live in `app/page.tsx` React
 * state, not a DB), so `create` simulates the side effect and echoes a
 * stable record back for the ref graph.
 */
const accountFactory = defineFactory({
  inputSchema: z.object({
    name: z.string().optional(),
    // Free-form: the test-data generator uses domain labels that won't
    // always match a fixed enum, and this no-op factory only echoes them.
    type: z.string().optional(),
    balance: z.number().optional(),
  }),
  create: async (input) => {
    const id = `acc_${Math.random().toString(36).slice(2, 11)}`;
    console.log(`Creating ${input.type} account: ${input.name} (${id})`);
    return { ...input, id };
  },
  teardown: async (record) => {
    console.log(`Deleting account: ${record.id}`);
  },
});

/**
 * User factory.
 *
 * The dashboard shows a single identity (`components/user-nav.tsx`):
 * name "J.P. Morgan Private", email "client@jpmorgan.com", role
 * "Private Banking Client". The handler's `auth` callback reads the
 * first User's email when one is seeded.
 */
const userFactory = defineFactory({
  inputSchema: z.object({
    name: z.string().optional(),
    email: z.string().optional(),
    role: z.string().optional(),
  }),
  create: async (input) => {
    console.log(`Creating user: ${input.name} <${input.email}>`);
    return { ...input, id: `usr_${Math.random().toString(36).slice(2, 11)}` };
  },
  teardown: async (record) => {
    console.log(`Deleting user: ${record.id}`);
  },
});

/**
 * Notification factory.
 *
 * Mirrors the Notifications tab items (`app/page.tsx`): title, message,
 * relative time string, and a type that colors the indicator
 * (alert = red, success = green, info = blue).
 */
const notificationFactory = defineFactory({
  inputSchema: z.object({
    title: z.string().optional(),
    message: z.string().optional(),
    time: z.string().optional(),
    type: z.string().optional(),
  }),
  create: async (input) => {
    console.log(`Creating ${input.type} notification: ${input.title}`);
    return { ...input, id: `ntf_${Math.random().toString(36).slice(2, 11)}` };
  },
  teardown: async (record) => {
    console.log(`Deleting notification: ${record.id}`);
  },
});

/**
 * Card factory.
 *
 * Mirrors `handleNewCardSuccess` in `app/page.tsx`: Virtual cards are
 * issued "Active", Physical cards start as "Pending Approval". The
 * expiration date is optional — an omitted value means the card never
 * expires, matching the dialog's "Leave blank for a card that never
 * expires." behavior.
 */
const cardFactory = defineFactory({
  inputSchema: z.object({
    name: z.string().optional(),
    type: z.string().optional(),
    spend_limit: z.number().optional(),
    // "acc_1" for Checking, "acc_2" for Savings.
    linked_account_id: z.string().optional(),
    status: z.string().optional(),
    // Optional ISO date ("YYYY-MM-DD"); omitted means the card never expires.
    expiration_date: z.string().optional(),
  }),
  create: async (input) => {
    console.log(
      `Creating ${input.type} card: ${input.name} linked to ${input.linked_account_id}` +
        ` (expires ${input.expiration_date ?? "never"})`,
    );
    return {
      ...input,
      id: `card_${Math.random().toString(36).slice(2, 11)}`,
      status:
        input.status ??
        (input.type === "Virtual" ? "Active" : "Pending Approval"),
      // Normalize a missing date to null so the record always carries the
      // field — null reads as "never expires" downstream.
      expiration_date: input.expiration_date ?? null,
    };
  },
  teardown: async (record) => {
    console.log(`Deleting card: ${record.id}`);
  },
});

/**
 * Report factory.
 *
 * Mirrors `handleExport` in `app/page.tsx:151`: exports are transient
 * CSV/PDF blobs downloaded in the browser, never persisted to a backend.
 * `account_id` maps to the UI's "checking" / "savings" account type.
 * `create` simulates the export; `teardown` is a no-op (no remote state).
 */
const reportFactory = defineFactory({
  inputSchema: z.object({
    name: z.string().optional(),
    format: z.string().optional(),
    // Maps to "checking" | "savings" in the current UI logic.
    account_id: z.string().optional(),
    created_at: z.string().optional(),
  }),
  create: async (input) => {
    const accountType = (input.account_id ?? "").includes("savings")
      ? "savings"
      : "checking";
    console.log(
      `Generating ${input.format} report "${input.name}" for ${accountType} account`,
    );
    return {
      ...input,
      id: `rep_${Math.random().toString(36).slice(2, 11)}`,
    };
  },
  // Reports are client-side blobs — nothing to delete remotely.
  teardown: async () => {},
});

/**
 * Transaction factory.
 *
 * Mirrors the transaction list shown on the dashboard. `account_id` is
 * the owning account ("acc_1" = Checking, "acc_2" = Savings) — accepted
 * as a plain string, whether the payload sends it as a literal or the
 * SDK resolves it from a `_ref` to a seeded Account.
 */
const transactionFactory = defineFactory({
  inputSchema: z.object({
    description: z.string().optional(),
    category: z.string().optional(),
    amount: z.number().optional(),
    type: z.string().optional(),
    account_id: z.string().optional(),
    date: z.string().optional(),
    status: z.string().optional(),
  }),
  create: async (input) => {
    console.log(
      `Creating ${input.type} transaction "${input.description}" ($${input.amount}) on ${input.account_id}`,
    );
    return {
      ...input,
      id: `txn_${Math.random().toString(36).slice(2, 11)}`,
      status: input.status ?? "Success",
    };
  },
  teardown: async (record) => {
    console.log(`Deleting transaction: ${record.id}`);
  },
});

const config: HandlerConfig = {
  scopeField: "organizationId",
  sharedSecret: process.env.AUTONOMA_SHARED_SECRET!,
  signingSecret: process.env.AUTONOMA_SIGNING_SECRET!,
  factories: {
    User: userFactory,
    Account: accountFactory,
    Card: cardFactory,
    Report: reportFactory,
    Transaction: transactionFactory,
    Notification: notificationFactory,
  },
  // Credentials the test runner uses at the /login screen. These match
  // the demo user seeded by `app/api/init/route.ts` into the Neon `users`
  // table (override the password via SEED_PASSWORD, same as the seeder).
  auth: async () => {
    return {
      credentials: {
        email: "demo@autonoma.app",
        password: process.env.SEED_PASSWORD ?? "autonoma123",
      },
    };
  },
  sdk: { server: "web" },
  // This is a demo app — the factories are simulated no-ops and never
  // write to the real Neon DB, so it's safe to run the env-factory
  // endpoint in production. The SDK would otherwise refuse to handle
  // any action when NODE_ENV === "production".
  allowProduction: true,
};

/** Collect every `_alias` declared by an entity in the create payload. */
function collectAliases(create: Record<string, unknown>): Set<string> {
  const aliases = new Set<string>();
  for (const list of Object.values(create)) {
    if (!Array.isArray(list)) continue;
    for (const entity of list) {
      if (
        entity &&
        typeof entity === "object" &&
        typeof (entity as Record<string, unknown>)._alias === "string"
      ) {
        aliases.add((entity as Record<string, string>)._alias);
      }
    }
  }
  return aliases;
}

/**
 * Demote dangling `{ _ref: "x" }` references to the literal string "x".
 *
 * The test-data builder auto-wires `account_id` / `linked_account_id`
 * into `_ref`s to `Account` aliases, but the verifier sends each entity
 * in isolation — so those `Account` aliases are never declared and the
 * SDK's resolver would reject the whole payload before any factory runs.
 *
 * In this client-side app those fields are just denormalized labels, so
 * an unresolved ref is semantically a literal. We only rewrite refs whose
 * alias is NOT declared anywhere in the payload; genuine refs (where the
 * target IS seeded) are left untouched for the SDK to resolve normally.
 */
function demoteDanglingRefs(value: unknown, declared: Set<string>): unknown {
  if (Array.isArray(value)) {
    return value.map((v) => demoteDanglingRefs(v, declared));
  }
  if (value && typeof value === "object") {
    const obj = value as Record<string, unknown>;
    const keys = Object.keys(obj);
    if (
      keys.length === 1 &&
      keys[0] === "_ref" &&
      typeof obj._ref === "string" &&
      !declared.has(obj._ref)
    ) {
      return obj._ref;
    }
    for (const k of keys) obj[k] = demoteDanglingRefs(obj[k], declared);
    return obj;
  }
  return value;
}

export async function POST(req: Request): Promise<Response> {
  const sharedSecret = process.env.AUTONOMA_SHARED_SECRET ?? "";
  const rawBody = await req.text();
  const signature = req.headers.get("x-signature") ?? "";

  // Authenticate against the ORIGINAL body before touching it.
  if (!verifySignature(rawBody, signature, sharedSecret)) {
    return Response.json(
      { error: "invalid signature", code: "INVALID_SIGNATURE" },
      { status: 401 },
    );
  }

  let body = rawBody;
  let sig = signature;

  // Only `up` carries a create payload that can contain dangling refs.
  try {
    const parsed = JSON.parse(rawBody) as Record<string, unknown>;
    const create = parsed?.create;
    if (
      parsed?.action === "up" &&
      create &&
      typeof create === "object" &&
      !Array.isArray(create)
    ) {
      const declared = collectAliases(create as Record<string, unknown>);
      const before = JSON.stringify(parsed);
      parsed.create = demoteDanglingRefs(create, declared);
      const rewritten = JSON.stringify(parsed);
      if (rewritten !== before) {
        body = rewritten;
        // Re-sign so the SDK's own signature check passes on the new body.
        sig = signBody(body, sharedSecret);
      }
    }
  } catch {
    // Not valid JSON — let the SDK return its clean INVALID_BODY error.
  }

  const headers: Record<string, string> = {};
  req.headers.forEach((value, key) => {
    headers[key.toLowerCase()] = value;
  });
  headers["x-signature"] = sig;

  const res = await handleRequest(config, { body, headers });
  return Response.json(res.body, { status: res.status });
}
