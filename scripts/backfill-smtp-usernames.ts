/**
 * One-off backfill: re-run provisionColdInfraMailbox for all COLD_INFRA mailboxes
 * on the 6 affected domains that were never registered in the ACS SmtpUsernames registry.
 *
 * provisionColdInfraMailbox is fully idempotent:
 *   - createSmtpUsername: checks-before-create (get → skip if already exists)
 *   - createSenderUsername: createOrUpdate (upsert)
 *   - createStalwartAccount: upsert (idempotent)
 *   - updateMailboxAdminFields: always overwrites (safe — same values)
 *
 * Safe to re-run multiple times.
 *
 * Usage:
 *   npx tsx scripts/backfill-smtp-usernames.ts [--dry-run]
 */

import "dotenv/config";
import { prisma } from "../src/lib/db";
import { provisionColdInfraMailbox } from "../src/services/cold-infra-provision.service";

const AFFECTED_DOMAINS = [
  "coldbirds.shop",
  "cold-birds.online",
  "coldbirdss.online",
  "coolbirds.online",
  "coldbird.online",
  "coldbird.xyz",
];

// Statuses that are past the initial PENDING provisioning step and could be
// missing their SmtpUsername (i.e. they exist in Stalwart but were never
// registered with ACS).
const TARGET_STATUSES = ["CREATED", "ACTIVE", "WARMING", "PAUSED", "SUSPENDED", "DISCONNECTED"] as const;

const isDryRun = process.argv.includes("--dry-run");

async function main(): Promise<void> {
  try {
    const mailboxes = await prisma.mailbox.findMany({
      where: {
        deletedAt: null,
        provider: "COLD_INFRA",
        status: { in: TARGET_STATUSES as unknown as ("CREATED" | "ACTIVE" | "WARMING" | "PAUSED" | "SUSPENDED" | "DISCONNECTED")[] },
        domain: {
          deletedAt: null,
          name: { in: AFFECTED_DOMAINS },
        },
      },
      select: {
        id: true,
        emailAddress: true,
        status: true,
        domain: { select: { name: true } },
      },
      orderBy: [{ domain: { name: "asc" } }, { emailAddress: "asc" }],
    });

    if (mailboxes.length === 0) {
      console.log("No mailboxes found matching the backfill criteria. Nothing to do.");
      return;
    }

    console.log(`Found ${mailboxes.length} mailbox(es) to backfill:${isDryRun ? " [DRY RUN — no changes will be made]" : ""}`);
    for (const m of mailboxes) {
      console.log(`  ${m.domain.name} | ${m.emailAddress} | ${m.status}`);
    }
    console.log();

    if (isDryRun) {
      console.log("Dry run complete. Re-run without --dry-run to apply.");
      return;
    }

    let succeeded = 0;
    let failed = 0;
    const failures: Array<{ email: string; error: string }> = [];

    for (const mailbox of mailboxes) {
      process.stdout.write(`  Provisioning ${mailbox.emailAddress} ... `);
      try {
        await provisionColdInfraMailbox(mailbox.id);
        // Re-fetch to detect if provisionColdInfraMailbox renamed the address
        const after = await prisma.mailbox.findUnique({ where: { id: mailbox.id }, select: { emailAddress: true } });
        const finalEmail = after?.emailAddress ?? mailbox.emailAddress;
        const wasRenamed = finalEmail !== mailbox.emailAddress;
        console.log(wasRenamed ? `OK → renamed to ${finalEmail}` : "OK");
        succeeded++;
      } catch (err) {
        const message = err instanceof Error ? err.message : String(err);
        // Capture full Azure SDK error details (code, statusCode, details[])
        const azureDetail = (() => {
          if (!err || typeof err !== "object") return "";
          const e = err as Record<string, unknown>;
          const parts: string[] = [];
          if (e["code"])       parts.push(`code=${String(e["code"])}`);
          if (e["statusCode"]) parts.push(`status=${String(e["statusCode"])}`);
          if (Array.isArray(e["details"]) && e["details"].length > 0) {
            parts.push(`details=${JSON.stringify(e["details"])}`);
          }
          return parts.length > 0 ? ` [${parts.join(", ")}]` : "";
        })();
        console.log(`FAILED: ${message}${azureDetail}`);
        failures.push({ email: mailbox.emailAddress, error: `${message}${azureDetail}` });
        failed++;
      }
    }

    console.log();
    console.log(`Done. ${succeeded} succeeded, ${failed} failed.`);

    if (failures.length > 0) {
      console.log("\nFailed mailboxes:");
      for (const f of failures) {
        console.log(`  ${f.email}: ${f.error}`);
      }
      process.exit(1);
    }
  } finally {
    await prisma.$disconnect();
  }
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
