          /**
 * End-to-end smoke test for Stalwart mailbox provisioning.
 *
 * Exercises the full lifecycle against the live Stalwart server:
 *   1. createStalwartAccount(email, password)   — JMAP account + password set
 *   2. SMTP submission (STARTTLS on 587) → self-send via Stalwart
 *   3. IMAP poll (TLS on 993) → find the message by Message-ID, then delete
 *   4. deleteStalwartAccount(email)             — JMAP account destroy
 *
 * Reads STALWART_BASE_URL, STALWART_API_KEY, STALWART_HOST from .env.
 * Defaults to a random alias under the first --domain argument (or env
 * STALWART_TEST_DOMAIN), so it never collides with a real mailbox.
 *
 * Usage:
 *   npx tsx scripts/test-stalwart-e2e.ts --domain coldbirds.com
 *   npx tsx scripts/test-stalwart-e2e.ts --email alice@coldbirds.com
 *   npx tsx scripts/test-stalwart-e2e.ts --keep         # don't delete account
 *
 * Exits 0 on full success, 1 on any step failure with a clear error message.
 */
/* eslint-disable no-console */
import "dotenv/config";

import { randomBytes } from "crypto";

import { ImapFlow } from "imapflow";
import nodemailer from "nodemailer";

import {
  createStalwartAccount,
  deleteStalwartAccount,
} from "../src/lib/stalwart";

// ─── Logging helpers ─────────────────────────────────────────────────────────

const RESET = "\x1b[0m";
const BLUE = "\x1b[34m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";

function step(msg: string): void {
  console.log(`${BLUE}→${RESET} ${msg}`);
}
function ok(msg: string): void {
  console.log(`${GREEN}✓${RESET} ${msg}`);
}
function warn(msg: string): void {
  console.log(`${YELLOW}!${RESET} ${msg}`);
}
function fail(msg: string): never {
  console.error(`${RED}✗${RESET} ${msg}`);
  process.exit(1);
}

// ─── Arg parsing ─────────────────────────────────────────────────────────────

type Args = {
  email: string;
  password: string;
  keep: boolean;
  host: string;
  smtpPort: number;
  imapPort: number;
  pollAttempts: number;
};

function parseArgs(): Args {
  const argv = process.argv.slice(2);
  const get = (name: string): string | undefined => {
    const idx = argv.findIndex((a) => a === `--${name}`);
    return idx >= 0 ? argv[idx + 1] : undefined;
  };
  const has = (name: string): boolean => argv.includes(`--${name}`);

  let email = get("email");
  if (!email) {
    const domain = get("domain") ?? process.env.STALWART_TEST_DOMAIN;
    if (!domain) {
      fail(
        "Either --email <addr> or --domain <domain> (or STALWART_TEST_DOMAIN env) is required",
      );
    }
    const tag = randomBytes(4).toString("hex");
    email = `e2etest-${tag}@${domain}`;
  }

  return {
    email,
    password: get("password") ?? randomBytes(16).toString("hex"),
    keep: has("keep"),
    host: get("host") ?? process.env.STALWART_HOST ?? "mail.coldbirds.com",
    smtpPort: Number(get("smtp-port") ?? 587),
    imapPort: Number(get("imap-port") ?? 993),
    pollAttempts: Number(get("poll-attempts") ?? 10),
  };
}

// ─── Steps ───────────────────────────────────────────────────────────────────

async function smtpSend(args: Args, messageId: string): Promise<void> {
  step(`SMTP connect ${args.host}:${args.smtpPort} (STARTTLS)`);
  const transporter = nodemailer.createTransport({
    host: args.host,
    port: args.smtpPort,
    secure: false, // STARTTLS
    requireTLS: true,
    auth: { user: args.email, pass: args.password },
  });

  step(`SMTP AUTH as ${args.email}`);
  await transporter.verify();
  ok("SMTP credentials accepted");

  step(`SMTP send → ${args.email} (Message-ID ${messageId})`);
  await transporter.sendMail({
    from: args.email,
    to: args.email,
    subject: `Stalwart E2E ${messageId}`,
    text: `Automated E2E test (${messageId}).\n`,
    headers: { "Message-ID": `<${messageId}@${args.host}>` },
  });
  transporter.close();
  ok("SMTP submission accepted");
}

async function imapPollAndDelete(args: Args, messageId: string): Promise<void> {
  step(`IMAP connect ${args.host}:${args.imapPort} (TLS)`);
  const client = new ImapFlow({
    host: args.host,
    port: args.imapPort,
    secure: true,
    auth: { user: args.email, pass: args.password },
    logger: false,
  });
  await client.connect();
  ok("IMAP login successful");

  try {
    const lock = await client.getMailboxLock("INBOX");
    try {
      step(
        `Polling INBOX for Message-ID <${messageId}@${args.host}> (${args.pollAttempts} attempts × 3s)`,
      );
      let foundUid: number | null = null;
      // Search by a unique substring of the subject — far more reliable than
      // imapflow's `header` filter, which can mis-handle angle-bracketed values.
      const subjectMarker = `Stalwart E2E ${messageId}`;
      for (let attempt = 1; attempt <= args.pollAttempts; attempt++) {
        const uids = await client.search({ subject: subjectMarker });
        if (uids && uids.length > 0) {
          foundUid = uids[uids.length - 1];
          break;
        }
        await new Promise((r) => setTimeout(r, 3000));
        if (attempt % 3 === 0) {
          warn(`still polling (attempt ${attempt}/${args.pollAttempts})`);
        }
      }
      if (foundUid === null) {
        throw new Error(
          `Message did not arrive within ${args.pollAttempts * 3}s — check Stalwart routing`,
        );
      }
      ok(`Found message uid=${foundUid}`);

      step(`Deleting message uid=${foundUid}`);
      await client.messageDelete([foundUid], { uid: true });
      ok("Message deleted");
    } finally {
      lock.release();
    }
  } finally {
    await client.logout();
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main(): Promise<void> {
  const args = parseArgs();

  console.log(`\n${BLUE}Stalwart E2E test${RESET}`);
  console.log(`  email:  ${args.email}`);
  console.log(`  host:   ${args.host}`);
  console.log(`  keep:   ${args.keep}\n`);

  if (!process.env.STALWART_BASE_URL || !process.env.STALWART_API_KEY) {
    fail("STALWART_BASE_URL and STALWART_API_KEY must be set in .env");
  }

  // 1. Create account
  step("createStalwartAccount(email, password)");
  const create = await createStalwartAccount(args.email, args.password);
  if (!create.ok) fail(`createStalwartAccount: ${create.error}`);
  ok("Stalwart account created");

  // 2 & 3. SMTP + IMAP round-trip
  const messageId = `e2e-${randomBytes(6).toString("hex")}`;
  let roundTripError: Error | null = null;
  try {
    await smtpSend(args, messageId);
    await imapPollAndDelete(args, messageId);
  } catch (err) {
    roundTripError = err instanceof Error ? err : new Error(String(err));
  }

  // 4. Cleanup
  if (!args.keep) {
    step("deleteStalwartAccount(email)");
    const del = await deleteStalwartAccount(args.email);
    if (!del.ok) {
      warn(`deleteStalwartAccount failed: ${del.error}`);
    } else {
      ok("Stalwart account deleted");
    }
  } else {
    warn(`--keep set — account left in place: ${args.email}`);
    warn(`   password: ${args.password}`);
  }

  if (roundTripError) fail(`SMTP/IMAP round-trip: ${roundTripError.message}`);

  console.log(`\n${GREEN}All E2E steps passed.${RESET}\n`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
