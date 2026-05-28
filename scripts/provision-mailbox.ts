/**
 * One-shot provisioning script.
 *
 * Usage:
 *   npx tsx scripts/provision-mailbox.ts --domain coldbird.online
 *   npx tsx scripts/provision-mailbox.ts --mailbox cmpo65dny000002k00pro2j5q
 *   npx tsx scripts/provision-mailbox.ts --domain coolbirds.online --dry-run
 *
 * What it does (in order):
 *   1. Advances Azure infra state machine to COMPLETED (ACS + email service + domain + DNS)
 *   2. Creates Azure SMTP username + sender username for each PENDING mailbox
 *   3. Creates Stalwart account for each mailbox
 *   4. Tests SMTP and IMAP connectivity
 *   5. Marks each mailbox ACTIVE (admin-confirmed)
 *
 * Requires DATABASE_URL + all AZURE_* + STALWART_* env vars to be set.
 * Copy .env.local or export from .env before running.
 */

import "dotenv/config";
import { prisma } from "@/lib/db";
import { advanceProvisionStep, provisionColdInfraMailbox } from "@/services/cold-infra-provision.service";
import { confirmMailboxAdmin } from "@/repositories/admin.repository";
import { findAdminMailboxById } from "@/repositories/admin.repository";
import { verifySmtpCredentials, verifyImapCredentials } from "@/services/mail-verify.service";

// ─── CLI args ─────────────────────────────────────────────────────────────────

const args = process.argv.slice(2);

function getArg(flag: string): string | undefined {
  const idx = args.indexOf(flag);
  return idx !== -1 ? args[idx + 1] : undefined;
}

const domainArg  = getArg("--domain");
const mailboxArg = getArg("--mailbox");
const dryRun     = args.includes("--dry-run");

if (!domainArg && !mailboxArg) {
  console.error("Usage: npx tsx scripts/provision-mailbox.ts --domain <name> | --mailbox <id> [--dry-run]");
  process.exit(1);
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function log(msg: string, data?: object) {
  const line = data ? `${msg} ${JSON.stringify(data)}` : msg;
  console.log(`[provision] ${line}`);
}

function err(msg: string, data?: object) {
  const line = data ? `${msg} ${JSON.stringify(data)}` : msg;
  console.error(`[provision:ERROR] ${line}`);
}

// ─── Step 1: Advance provision state machine until COMPLETED ─────────────────

async function advanceUntilCompleted(domainId: string, domainName: string): Promise<string[]> {
  log(`Advancing provision for domain '${domainName}' (${domainId}) ...`);

  const MAX_ITERATIONS = 60; // 60 × 30s = 30 min max
  let iterations = 0;

  while (iterations < MAX_ITERATIONS) {
    iterations++;

    const provision = await advanceProvisionStep(domainId);
    log(`  step ${iterations}: status=${provision.status}`, provision.errorMessage ? { error: provision.errorMessage } : {});

    if (provision.status === "COMPLETED") {
      log("Domain provision COMPLETED");
      // Return PENDING mailbox IDs
      const rows = await prisma.mailbox.findMany({
        where: { domainId, deletedAt: null, provider: "COLD_INFRA", status: "PENDING" },
        select: { id: true },
      });
      return rows.map((r) => r.id);
    }

    if (provision.status === "FAILED") {
      throw new Error(`Provision FAILED: ${provision.errorMessage ?? "unknown error"}`);
    }

    // Wait between iterations based on current state
    const waitMs =
      provision.status === "VERIFYING_DOMAIN" ? 30_000 :
      provision.errorMessage ? 10_000 : 5_000;

    if (!dryRun) {
      log(`  waiting ${waitMs / 1000}s ...`);
      await new Promise((r) => setTimeout(r, waitMs));
    } else {
      log("  [dry-run] skipping wait");
      break;
    }
  }

  throw new Error("Provision did not complete within maximum iterations");
}

// ─── Step 2: Provision a single mailbox (Azure + Stalwart) ───────────────────

async function provisionOne(mailboxId: string): Promise<void> {
  log(`Provisioning mailbox ${mailboxId} ...`);

  if (dryRun) {
    log("  [dry-run] skipping Azure/Stalwart calls");
    return;
  }

  await provisionColdInfraMailbox(mailboxId);
  log(`  mailbox ${mailboxId}: Azure SMTP + Stalwart account created`);
}

// ─── Step 3: Test SMTP and IMAP ───────────────────────────────────────────────

async function testConnectivity(mailboxId: string): Promise<{ smtpOk: boolean; imapOk: boolean; errors: string[] }> {
  const m = await findAdminMailboxById(mailboxId);
  if (!m) throw new Error(`Mailbox ${mailboxId} not found after provisioning`);

  const missing: string[] = [];
  if (!m.smtpHost)     missing.push("smtpHost");
  if (!m.smtpUsername) missing.push("smtpUsername");
  if (!m.smtpPassword) missing.push("smtpPassword");
  if (!m.imapHost)     missing.push("imapHost");
  if (!m.imapUsername) missing.push("imapUsername");
  if (!m.imapPassword) missing.push("imapPassword");

  if (missing.length > 0) {
    return { smtpOk: false, imapOk: false, errors: [`Missing fields: ${missing.join(", ")}`] };
  }

  log(`  testing SMTP ${m.smtpHost}:${m.smtpPort} for ${m.smtpUsername} ...`);
  log(`  testing IMAP ${m.imapHost}:${m.imapPort} for ${m.imapUsername} ...`);

  const [smtpResult, imapResult] = await Promise.all([
    verifySmtpCredentials(m.smtpHost!, m.smtpPort!, m.smtpUsername!, m.smtpPassword!),
    verifyImapCredentials(m.imapHost!, m.imapPort!, m.imapUsername!, m.imapPassword!),
  ]);

  const errors: string[] = [];
  if (!smtpResult.success && smtpResult.error) errors.push(`SMTP: ${smtpResult.error}`);
  if (!imapResult.success && imapResult.error) errors.push(`IMAP: ${imapResult.error}`);

  return { smtpOk: smtpResult.success, imapOk: imapResult.success, errors };
}

// ─── Step 4: Confirm mailbox as ACTIVE ────────────────────────────────────────

async function confirmActive(mailboxId: string): Promise<void> {
  const m = await findAdminMailboxById(mailboxId);
  if (!m) throw new Error(`Mailbox ${mailboxId} not found`);

  if (!m.smtpHost || !m.smtpUsername || !m.smtpPassword || !m.imapHost || !m.imapUsername || !m.imapPassword) {
    throw new Error(`Mailbox ${mailboxId} is missing SMTP/IMAP credentials — cannot confirm`);
  }

  if (dryRun) {
    log(`  [dry-run] would confirm mailbox ${mailboxId} as ACTIVE`);
    return;
  }

  await confirmMailboxAdmin(mailboxId, {
    smtpHost: m.smtpHost,
    smtpPort: m.smtpPort!,
    smtpUsername: m.smtpUsername,
    smtpPassword: m.smtpPassword,
    imapHost: m.imapHost,
    imapPort: m.imapPort!,
    imapUsername: m.imapUsername,
    imapPassword: m.imapPassword,
  });

  log(`  mailbox ${mailboxId}: status → ACTIVE`);
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  try {
    let mailboxIds: string[] = [];

    if (mailboxArg) {
      // Single mailbox mode: provision just one mailbox (domain must already be COMPLETED)
      const mailbox = await prisma.mailbox.findUnique({
        where: { id: mailboxArg },
        select: { id: true, emailAddress: true, domainId: true, domain: { select: { name: true } } },
      });
      if (!mailbox) {
        err(`Mailbox ${mailboxArg} not found`);
        process.exit(1);
      }
      log(`Single-mailbox mode: ${mailbox.emailAddress} on ${mailbox.domain.name}`);
      mailboxIds = [mailboxArg];
    } else if (domainArg) {
      // Domain mode: advance infra + provision all PENDING mailboxes
      const domain = await prisma.domain.findFirst({
        where: { name: domainArg, deletedAt: null },
        select: { id: true, name: true, coldInfraProvision: { select: { id: true, status: true, errorMessage: true } } },
      });
      if (!domain) {
        err(`Domain '${domainArg}' not found in database`);
        process.exit(1);
      }
      if (!domain.coldInfraProvision) {
        err(`Domain '${domainArg}' has no ColdInfraProvision record. Create one first.`);
        process.exit(1);
      }

      log(`Domain mode: ${domain.name}`, {
        provisionStatus: domain.coldInfraProvision.status,
        errorMessage: domain.coldInfraProvision.errorMessage,
      });

      if (domain.coldInfraProvision.status === "COMPLETED") {
        log("Domain provision already COMPLETED — skipping infra advance");
        const rows = await prisma.mailbox.findMany({
          where: { domainId: domain.id, deletedAt: null, provider: "COLD_INFRA", status: "PENDING" },
          select: { id: true },
        });
        mailboxIds = rows.map((r) => r.id);
        log(`Found ${mailboxIds.length} PENDING mailbox(es) to provision`);
      } else {
        mailboxIds = await advanceUntilCompleted(domain.id, domain.name);
        log(`Infra complete — ${mailboxIds.length} PENDING mailbox(es) to provision`);
      }
    }

    if (mailboxIds.length === 0) {
      log("No PENDING mailboxes found. Nothing to do.");
      return;
    }

    // ── Provision + test + confirm each mailbox ──────────────────────────────
    const results: Array<{
      mailboxId: string;
      email: string;
      provisioned: boolean;
      smtpOk: boolean;
      imapOk: boolean;
      confirmed: boolean;
      error?: string;
    }> = [];

    for (const mailboxId of mailboxIds) {
      const mailboxRow = await prisma.mailbox.findUnique({
        where: { id: mailboxId },
        select: { emailAddress: true },
      });
      const email = mailboxRow?.emailAddress ?? mailboxId;

      try {
        // Step 2: Azure + Stalwart provisioning
        await provisionOne(mailboxId);

        // Step 3: SMTP / IMAP test
        const conn = await testConnectivity(mailboxId);
        log(`  ${email}: SMTP=${conn.smtpOk} IMAP=${conn.imapOk}`, conn.errors.length ? { errors: conn.errors } : {});

        // Step 4: Confirm as ACTIVE (even if connectivity test warns — let admin verify)
        if (conn.smtpOk && conn.imapOk) {
          await confirmActive(mailboxId);
          results.push({ mailboxId, email, provisioned: true, smtpOk: conn.smtpOk, imapOk: conn.imapOk, confirmed: true });
        } else {
          err(`  ${email}: connectivity test FAILED — not confirming. Errors: ${conn.errors.join("; ")}`);
          results.push({ mailboxId, email, provisioned: true, smtpOk: conn.smtpOk, imapOk: conn.imapOk, confirmed: false, error: conn.errors.join("; ") });
        }
      } catch (e) {
        const msg = e instanceof Error ? e.message : String(e);
        err(`  ${email}: ERROR — ${msg}`);
        results.push({ mailboxId, email, provisioned: false, smtpOk: false, imapOk: false, confirmed: false, error: msg });
      }
    }

    // ── Summary ─────────────────────────────────────────────────────────────
    console.log("\n=== PROVISION SUMMARY ===");
    console.log(`Total: ${results.length} | Confirmed ACTIVE: ${results.filter((r) => r.confirmed).length} | Failed: ${results.filter((r) => !r.confirmed).length}`);
    console.table(results.map((r) => ({
      email: r.email,
      provisioned: r.provisioned ? "✓" : "✗",
      SMTP: r.smtpOk ? "OK" : "FAIL",
      IMAP: r.imapOk ? "OK" : "FAIL",
      status: r.confirmed ? "ACTIVE" : "PENDING",
      error: r.error ?? "",
    })));

    const failed = results.filter((r) => !r.confirmed);
    if (failed.length > 0) {
      process.exitCode = 1;
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((e) => {
  err(e instanceof Error ? e.message : String(e));
  process.exit(1);
});
