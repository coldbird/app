/**
 * One-off backfill: promote COLD_INFRA mailboxes from CREATED → ACTIVE
 * where adminConfirmed = true.
 *
 * Background: autoConfirmProvisionedMailbox sets adminConfirmed=true and
 * status=ACTIVE, but a cohort of mailboxes landed in CREATED+confirmed due to
 * a prior code path that confirmed without advancing the status. The UI shows
 * "Created" + "Confirmed" badges — they should show "Active".
 *
 * Criteria:
 *   - provider = COLD_INFRA
 *   - status   = CREATED
 *   - adminConfirmed = true
 *   - deletedAt IS NULL
 *
 * Safe to re-run: WHERE clause means already-ACTIVE rows are untouched.
 *
 * Usage:
 *   npx tsx scripts/backfill-created-to-active.ts [--dry-run]
 */

import "dotenv/config";
import { prisma } from "../src/lib/db";

const isDryRun = process.argv.includes("--dry-run");

function log(msg: string) {
  console.log(`[backfill-created-to-active] ${msg}`);
}

async function main(): Promise<void> {
  log(`Starting${isDryRun ? " (DRY RUN)" : ""}…`);

  const targets = await prisma.mailbox.findMany({
    where: {
      provider: "COLD_INFRA",
      status: "CREATED",
      adminConfirmed: true,
      deletedAt: null,
    },
    select: {
      id: true,
      emailAddress: true,
    },
  });

  log(`Found ${targets.length} mailbox(es) to promote CREATED → ACTIVE.`);

  if (targets.length === 0) {
    log("Nothing to do.");
    return;
  }

  for (const mb of targets) {
    log(`  ${isDryRun ? "[dry-run] would update" : "updating"} ${mb.emailAddress} (${mb.id})`);
  }

  if (isDryRun) {
    log("Dry-run complete — no changes written.");
    return;
  }

  const result = await prisma.mailbox.updateMany({
    where: {
      provider: "COLD_INFRA",
      status: "CREATED",
      adminConfirmed: true,
      deletedAt: null,
    },
    data: {
      status: "ACTIVE",
    },
  });

  log(`Done. ${result.count} mailbox(es) promoted to ACTIVE.`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
