/**
 * Backfill system mailboxes (bounce, postmaster, noreply-dmarc) for all
 * COMPLETED ColdInfraProvision records that don't have them yet.
 *
 * Creates PENDING Mailbox DB rows. Does NOT call Azure or Stalwart directly —
 * the existing dispatch cron picks up PENDING COLD_INFRA mailboxes on its
 * next 15-minute cycle and provisions them through the Lambda pipeline.
 *
 * Idempotent: skips domains where the emails already exist.
 *
 * Usage:
 *   npx tsx scripts/backfill-system-mailboxes.ts [--dry-run]
 */

import "dotenv/config";
import { prisma } from "../src/lib/db";
import { createSystemMailboxRecords } from "../src/repositories/cold-infra.repository";

const isDryRun = process.argv.includes("--dry-run");

function log(msg: string) {
  console.log(`[backfill-system-mailboxes] ${msg}`);
}

async function main(): Promise<void> {
  log(`Starting${isDryRun ? " (DRY RUN)" : ""}…`);

  const provisions = await prisma.coldInfraProvision.findMany({
    where: { status: "COMPLETED" },
    select: {
      id: true,
      customerId: true,
      domainId: true,
      azureDomainName: true,
      systemMailboxesCreated: true,
    },
  });

  log(`Found ${provisions.length} COMPLETED provision(s).`);

  let totalCreated = 0;
  let totalSkipped = 0;
  let totalErrors = 0;
  let alreadyDone = 0;

  for (const p of provisions) {
    if (!p.azureDomainName) {
      log(`  SKIP ${p.id} — no azureDomainName`);
      totalSkipped++;
      continue;
    }

    if (p.systemMailboxesCreated) {
      alreadyDone++;
      continue;
    }

    if (isDryRun) {
      log(`  [dry-run] would create system mailboxes for ${p.azureDomainName} (provision ${p.id})`);
      continue;
    }

    try {
      const result = await createSystemMailboxRecords({
        provisionId: p.id,
        customerId: p.customerId,
        domainId: p.domainId,
        domainName: p.azureDomainName,
      });
      log(`  ${p.azureDomainName}: created=${result.createdCount}, skipped=${result.skippedCount}`);
      totalCreated += result.createdCount;
      totalSkipped += result.skippedCount;
    } catch (err) {
      log(`  ERROR ${p.azureDomainName}: ${err instanceof Error ? err.message : String(err)}`);
      totalErrors++;
    }
  }

  log("─── Summary ───");
  log(`  Provisions processed: ${provisions.length}`);
  log(`  Already done (skipped): ${alreadyDone}`);
  log(`  Mailboxes created: ${totalCreated}`);
  log(`  Mailboxes skipped (existing): ${totalSkipped}`);
  log(`  Errors: ${totalErrors}`);

  if (isDryRun) {
    log("Dry-run complete — no changes written.");
  }

  await prisma.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
