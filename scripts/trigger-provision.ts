/**
 * Manually triggers the cold-infra auto-provision flow for a domain by calling
 * the same HTTP API endpoints the Lambda uses, without waiting for the 15-min
 * EventBridge cron window.
 *
 * Usage:
 *   npx tsx scripts/trigger-provision.ts --domain coldbirds.shop
 *   npx tsx scripts/trigger-provision.ts --domain-id clxxx...         # by provision ID
 *   npx tsx scripts/trigger-provision.ts --domain coolbirds.online --url https://app.coldbirds.com
 *   npx tsx scripts/trigger-provision.ts --domain coldbirds.shop --no-mailboxes
 *   npx tsx scripts/trigger-provision.ts --domain coldbirds.shop --fast   # skip waits (test infra state only)
 *
 * Reads APP_URL and CRON_SECRET from .env (defaults to http://localhost:3000).
 * All calls go through the real HTTP API, exercising the same code path as Lambda.
 *
 * Exit codes:
 *   0 — completed (domain + all mailboxes provisioned)
 *   1 — provision FAILED or connectivity error
 *   2 — bad usage
 */
/* eslint-disable no-console */
import "dotenv/config";

import { prisma } from "@/lib/db";
import { createColdInfraProvision } from "@/repositories/cold-infra.repository";
import type {
  AdvanceProvisionResponse,
  ProvisionMailboxResponse,
} from "@/types/cold-infra-auto-provision.types";

// ─── Colours ─────────────────────────────────────────────────────────────────

const R = "\x1b[0m";
const BLUE = "\x1b[34m";
const GREEN = "\x1b[32m";
const RED = "\x1b[31m";
const YELLOW = "\x1b[33m";
const CYAN = "\x1b[36m";
const DIM = "\x1b[2m";

const step = (msg: string) => console.log(`${BLUE}→${R} ${msg}`);
const ok = (msg: string) => console.log(`${GREEN}✓${R} ${msg}`);
const warn = (msg: string) => console.log(`${YELLOW}!${R} ${msg}`);
const info = (msg: string) => console.log(`${DIM}  ${msg}${R}`);
const fail = (msg: string): never => {
  console.error(`${RED}✗${R} ${msg}`);
  process.exit(1);
};

// ─── Arg parsing ─────────────────────────────────────────────────────────────

const argv = process.argv.slice(2);
const getArg = (flag: string) => {
  const i = argv.indexOf(flag);
  return i !== -1 ? argv[i + 1] : undefined;
};

const domainNameArg = getArg("--domain");
const domainIdArg = getArg("--domain-id");
const urlOverride = getArg("--url");
const noMailboxes = argv.includes("--no-mailboxes");
const fast = argv.includes("--fast"); // Skip inter-step sleeps (useful for smoke-testing)

if (!domainNameArg && !domainIdArg) {
  console.error(
    "Usage: npx tsx scripts/trigger-provision.ts --domain <name> | --domain-id <id>\n" +
      "       [--url <app-url>] [--no-mailboxes] [--fast]",
  );
  process.exit(2);
}

// ─── Config ───────────────────────────────────────────────────────────────────

const APP_URL = (urlOverride ?? process.env.NEXT_PUBLIC_APP_URL ?? "http://localhost:3000").replace(
  /\/$/,
  "",
);
const CRON_SECRET = process.env.CRON_SECRET ?? "";

if (!CRON_SECRET) fail("CRON_SECRET env var not set — check your .env file.");

// Delays mirror the Lambda for realistic testing but are capped lower in --fast mode
const DELAY_ACTIVE_MS = fast ? 1_000 : 5_000;
const DELAY_PENDING_ERR_MS = fast ? 2_000 : 10_000;
const DELAY_VERIFYING_MS = fast ? 5_000 : 30_000;
const MAX_ADVANCE_ITERATIONS = 60; // 60 × 30s = up to 30 min for DNS verification

// ─── HTTP helpers ─────────────────────────────────────────────────────────────

async function postJson<T>(path: string, body: object): Promise<T> {
  const url = `${APP_URL}${path}`;
  const res = await fetch(url, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${CRON_SECRET}`,
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(120_000),
  });

  if (!res.ok) {
    const text = await res.text().catch(() => "");
    fail(`POST ${url} → HTTP ${res.status}: ${text}`);
  }

  return res.json() as Promise<T>;
}

// ─── Lookup: domain → provision ID ───────────────────────────────────────────

async function resolveDomainId(): Promise<{ domainId: string; domainName: string }> {
  if (domainIdArg) {
    // domainIdArg is the ColdInfraProvision.id — resolve from DB to get domain name
    const provision = await prisma.coldInfraProvision.findUnique({
      where: { id: domainIdArg },
      select: { domainId: true, domain: { select: { name: true } } },
    });
    if (!provision) fail(`No ColdInfraProvision with id '${domainIdArg}'`);
    // After the null-check above, TypeScript still sees null here — use non-null assertion
    return { domainId: provision!.domainId, domainName: provision!.domain.name };
  }

  const domain = await prisma.domain.findFirst({
    where: { name: domainNameArg!, deletedAt: null },
    select: {
      id: true,
      name: true,
      customerId: true,
      coldInfraProvision: {
        select: { id: true, status: true, errorMessage: true, failedStep: true },
      },
    },
  });

  if (!domain) fail(`Domain '${domainNameArg}' not found (or soft-deleted).`);

  const prov = domain!.coldInfraProvision;
  if (!prov) {
    step(`No ColdInfraProvision record found — creating one automatically …`);
    await createColdInfraProvision(domain!.customerId, domain!.id, domain!.name);
    ok(`Created provision record for '${domain!.name}' (starting from PENDING)`);
  } else {
    info(`provision id: ${prov.id}  current status: ${prov.status}`);
    if (prov.errorMessage) info(`last error: ${prov.errorMessage}`);
    if (prov.failedStep)   info(`failed step: ${prov.failedStep}`);
  }

  return { domainId: domain!.id, domainName: domain!.name };
}

// ─── Step 1: Advance state machine until COMPLETED ───────────────────────────

async function advanceLoop(domainId: string, domainName: string): Promise<string[]> {
  step(`Advancing provision for '${domainName}' via ${APP_URL}/api/cron/cold-infra-provision/advance`);

  for (let i = 1; i <= MAX_ADVANCE_ITERATIONS; i++) {
    const result = await postJson<AdvanceProvisionResponse>(
      "/api/cron/cold-infra-provision/advance",
      { domainId },
    );

    const statusLabel = result.status === "COMPLETED"
      ? `${GREEN}${result.status}${R}`
      : result.status === "FAILED"
        ? `${RED}${result.status}${R}`
        : `${CYAN}${result.status}${R}`;

    const errorPart = result.errorMessage ? `  ${YELLOW}error: ${result.errorMessage}${R}` : "";
    info(`iteration ${i}: status=${statusLabel}${errorPart}`);

    if (result.status === "COMPLETED") {
      ok(`Domain '${domainName}' provisioned — ${result.pendingMailboxIds.length} mailbox(es) to provision`);
      return result.pendingMailboxIds;
    }

    if (result.status === "FAILED") {
      // The API already reset the record to PENDING — just log and retry.
      // Unlike the Lambda (which must stop and let the cron re-enqueue after 15 min),
      // this local script continues the loop immediately.
      warn(
        `Provision step FAILED: ${result.errorMessage ?? "unknown"} — retrying …`,
      );
    }

    // Calculate delay (mirrors Lambda timing; extra back-off after FAILED)
    const delayMs =
      result.status === "VERIFYING_DOMAIN"
        ? DELAY_VERIFYING_MS
        : result.status === "FAILED" || result.errorMessage
          ? DELAY_PENDING_ERR_MS
          : DELAY_ACTIVE_MS;

    if (i === MAX_ADVANCE_ITERATIONS) {
      fail(`Hit maximum iterations (${MAX_ADVANCE_ITERATIONS}) without completing for '${domainName}'.`);
    }

    if (delayMs > 0) {
      info(`waiting ${delayMs / 1000}s before next advance call …`);
      await new Promise((res) => setTimeout(res, delayMs));
    }
  }

  // Unreachable — loop always breaks above, but satisfies TypeScript
  return [];
}

// ─── Step 2: Provision mailboxes ─────────────────────────────────────────────

async function provisionMailboxes(
  mailboxIds: string[],
): Promise<{ id: string; ok: boolean; error?: string }[]> {
  if (mailboxIds.length === 0) {
    info("No pending mailboxes to provision.");
    return [];
  }

  step(`Provisioning ${mailboxIds.length} mailbox(es) sequentially …`);

  const results: { id: string; ok: boolean; error?: string }[] = [];

  for (const mailboxId of mailboxIds) {
    info(`provisioning mailbox ${mailboxId} …`);
    try {
      const result = await postJson<ProvisionMailboxResponse>(
        "/api/cron/cold-infra-provision/provision-mailbox",
        { mailboxId },
      );

      if (result.ok) {
        ok(`mailbox ${mailboxId} provisioned`);
        results.push({ id: mailboxId, ok: true });
      } else {
        warn(`mailbox ${mailboxId} failed: ${result.error ?? "unknown"}`);
        results.push({ id: mailboxId, ok: false, error: result.error });
      }
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      warn(`mailbox ${mailboxId} threw: ${msg}`);
      results.push({ id: mailboxId, ok: false, error: msg });
    }
  }

  return results;
}

// ─── Summary table ────────────────────────────────────────────────────────────

function printSummary(
  domainName: string,
  mailboxResults: { id: string; ok: boolean; error?: string }[],
) {
  console.log("\n" + "─".repeat(60));
  console.log(`  ${GREEN}SUMMARY${R}  domain: ${domainName}`);
  console.log("─".repeat(60));
  console.log(`  Domain infra:   ${GREEN}COMPLETED${R}`);
  if (mailboxResults.length === 0 && !noMailboxes) {
    console.log(`  Mailboxes:      ${DIM}none pending${R}`);
  }
  for (const m of mailboxResults) {
    const tag = m.ok ? `${GREEN}OK${R}     ` : `${RED}FAILED${R} `;
    const extra = m.error ? `  ← ${m.error}` : "";
    console.log(`  Mailbox ${m.id.slice(-8)}:  ${tag}${extra}`);
  }
  console.log("─".repeat(60));

  const failed = mailboxResults.filter((m) => !m.ok);
  if (failed.length > 0) {
    console.log(
      `\n${YELLOW}${failed.length} mailbox(es) failed — re-run with:${R}`,
    );
    for (const m of failed) {
      console.log(
        `  npx tsx scripts/trigger-provision.ts --domain ${domainName}  (or fix the error and retry)`,
      );
    }
  }
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  console.log(`${CYAN}coldBirds provision trigger${R}  →  ${APP_URL}${fast ? "  [fast mode]" : ""}\n`);

  const { domainId, domainName } = await resolveDomainId();

  // Step 1: Advance infra state machine
  const pendingMailboxIds = await advanceLoop(domainId, domainName);

  // Step 2: Provision mailboxes (unless suppressed)
  let mailboxResults: { id: string; ok: boolean; error?: string }[] = [];
  if (!noMailboxes) {
    mailboxResults = await provisionMailboxes(pendingMailboxIds);
  } else {
    info("--no-mailboxes: skipping mailbox provisioning step");
  }

  printSummary(domainName, mailboxResults);

  const anyFailed = mailboxResults.some((m) => !m.ok);
  process.exit(anyFailed ? 1 : 0);
}

main().catch((e) => {
  console.error(`${RED}Unhandled error:${R}`, e instanceof Error ? e.message : e);
  process.exit(1);
});
