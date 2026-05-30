/**
 * Backfill: Push Stalwart-generated DKIM (and MX) DNS records to Cloudflare
 * for all active COLD_INFRA domains that are missing them.
 *
 * Why this is needed:
 *   provisionColdInfraMailbox (auto-provision flow) registers the domain in
 *   Stalwart (ensureStalwartDomain) and creates per-mailbox accounts, but it
 *   never pushed the resulting DKIM TXT records to Cloudflare. Only the manual
 *   admin action (provisionStalwartForMailboxAction) did that sync — so any
 *   domain that wasn't manually re-triggered is missing DKIM in DNS.
 *
 * What this script does (per domain):
 *   1. ensureStalwartDomain(domain) — idempotent, no-op if already registered
 *   2. getStalwartDnsRecords(domain) — fetch BIND zone file from Stalwart JMAP
 *   3. Filter out SPF TXT records (preserve Azure ACS v=spf1 include:...)
 *   4. syncStalwartDnsRecords(cfZoneId, records) — upsert to Cloudflare + verify
 *
 * Safe to re-run at any time.
 *
 * Usage:
 *   npx tsx scripts/backfill-stalwart-dkim.ts [--dry-run]
 */

import "dotenv/config";
import { prisma } from "../src/lib/db";
import { ensureStalwartDomain, getStalwartDnsRecords } from "../src/lib/stalwart";
import { syncStalwartDnsRecords } from "../src/services/cloudflare.service";

const isDryRun = process.argv.includes("--dry-run");

type DomainRow = {
  id: string;
  name: string;
  cloudflareZoneId: string;
};

type Result = {
  domain: string;
  status: "ok" | "skipped" | "error";
  missing?: string[];
  error?: string;
};

async function main(): Promise<void> {
  // Find all non-deleted domains with a Cloudflare zone that have at least one
  // active COLD_INFRA mailbox.
  const domains = await prisma.domain.findMany({
    where: {
      deletedAt: null,
      cloudflareZoneId: { not: null },
      mailboxes: {
        some: {
          deletedAt: null,
          provider: "COLD_INFRA",
        },
      },
    },
    select: {
      id: true,
      name: true,
      cloudflareZoneId: true,
    },
    orderBy: { name: "asc" },
  }) as DomainRow[];

  if (domains.length === 0) {
    console.log("No eligible COLD_INFRA domains found. Nothing to do.");
    await prisma.$disconnect();
    return;
  }

  console.log(
    `Found ${domains.length} COLD_INFRA domain(s) to backfill:${isDryRun ? " [DRY RUN — no changes will be made]" : ""}`,
  );
  for (const d of domains) {
    console.log(`  ${d.name}  (zone: ${d.cloudflareZoneId})`);
  }
  console.log();

  if (isDryRun) {
    console.log("Dry run complete. Re-run without --dry-run to apply.");
    await prisma.$disconnect();
    return;
  }

  const results: Result[] = [];

  for (const domain of domains) {
    process.stdout.write(`Processing ${domain.name} ... `);

    try {
      // Step 1: ensure domain is registered in Stalwart (idempotent)
      const ensureResult = await ensureStalwartDomain(domain.name);
      if (!ensureResult.ok) {
        const msg = `ensureStalwartDomain failed: ${ensureResult.error}`;
        console.log(`ERROR — ${msg}`);
        results.push({ domain: domain.name, status: "error", error: msg });
        continue;
      }

      // Step 2: fetch Stalwart DNS records (zone file)
      const dnsResult = await getStalwartDnsRecords(domain.name);
      if (!dnsResult.ok) {
        const msg = `getStalwartDnsRecords failed: ${dnsResult.error}`;
        console.log(`ERROR — ${msg}`);
        results.push({ domain: domain.name, status: "error", error: msg });
        continue;
      }

      const allRecords = dnsResult.records;
      if (allRecords.length === 0) {
        console.log("SKIPPED (no records in zone file)");
        results.push({ domain: domain.name, status: "skipped" });
        continue;
      }

      // Step 3: filter SPF (preserve Azure ACS v=spf1 record)
      const recordsToSync = allRecords.filter(
        (r) => !(r.type === "TXT" && r.content.startsWith("v=spf1")),
      );

      if (recordsToSync.length === 0) {
        console.log("SKIPPED (only SPF records — nothing to sync)");
        results.push({ domain: domain.name, status: "skipped" });
        continue;
      }

      // Step 4: upsert to Cloudflare + read-back verify
      const syncResult = await syncStalwartDnsRecords(domain.cloudflareZoneId, recordsToSync);

      if (!syncResult.success) {
        const msg = `Cloudflare sync failed: ${syncResult.error}`;
        console.log(`ERROR — ${msg}`);
        results.push({ domain: domain.name, status: "error", error: msg });
        continue;
      }

      if (!syncResult.data?.verified) {
        const missing = syncResult.data?.missing ?? [];
        const msg = `DNS write succeeded but read-back missing: ${missing.join(", ")}`;
        console.log(`WARN — ${msg}`);
        results.push({ domain: domain.name, status: "error", error: msg, missing });
        continue;
      }

      const dkimRecords = recordsToSync
        .filter((r) => r.name.includes("._domainkey."))
        .map((r) => r.name);
      console.log(`OK  (DKIM: ${dkimRecords.join(", ") || "none written"})`);
      results.push({ domain: domain.name, status: "ok" });
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.log(`ERROR — ${msg}`);
      results.push({ domain: domain.name, status: "error", error: msg });
    }
  }

  // ── Summary ──────────────────────────────────────────────────────────────
  console.log("\n─── Summary ───────────────────────────────────────");
  const ok = results.filter((r) => r.status === "ok");
  const skipped = results.filter((r) => r.status === "skipped");
  const failed = results.filter((r) => r.status === "error");

  console.log(`  OK      : ${ok.length}`);
  console.log(`  Skipped : ${skipped.length}`);
  console.log(`  Failed  : ${failed.length}`);

  if (failed.length > 0) {
    console.log("\nFailed domains:");
    for (const f of failed) {
      console.log(`  ${f.domain}: ${f.error}`);
    }
    process.exitCode = 1;
  }

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
