/**
 * Diagnose and fix a stuck VERIFYING_DOMAIN provision.
 *
 * 1. Reads current Azure verification states directly
 * 2. Fixes Cloudflare DNS (deduplicate SPF, ensure all required records exist)
 * 3. Re-triggers Azure domain verification for all 4 types
 * 4. Reads updated Azure verification states
 *
 * Usage:
 *   npx tsx scripts/fix-domain-verification.ts <domain>
 *   npx tsx scripts/fix-domain-verification.ts coldbirds.online
 */

import { prisma } from "@/lib/db";
import {
  checkDomainVerificationStatus,
  initiateDomainVerification,
  type AzureVerificationRecords
} from "@/lib/azure-communication";
import { addAzureVerificationRecords } from "@/services/cloudflare.service";

async function main() {
  const domainArg = process.argv[2];
  if (!domainArg) {
    console.error("Usage: npx tsx scripts/fix-domain-verification.ts <domain>");
    process.exit(1);
  }

  // ─── Load provision record ────────────────────────────────────────────────
  const domain = await prisma.domain.findFirst({
    where: { name: domainArg },
    select: {
      id: true,
      cloudflareZoneId: true,
      coldInfraProvision: {
        select: {
          id: true,
          status: true,
          resourceGroup: true,
          ecsName: true,
          azureDomainName: true,
          verificationRecords: true,
        },
      },
    },
  });

  if (!domain?.coldInfraProvision) {
    console.error(`No provision record found for domain: ${domainArg}`);
    await prisma.$disconnect();
    process.exit(1);
  }

  const p = domain.coldInfraProvision;
  const zoneId = domain.cloudflareZoneId;

  console.log(`\nDomain     : ${domainArg}`);
  console.log(`Provision  : ${p.id}  status=${p.status}`);
  console.log(`Resource   : ${p.resourceGroup}`);
  console.log(`ECS        : ${p.ecsName}`);
  console.log(`Azure name : ${p.azureDomainName}`);
  console.log(`Zone ID    : ${zoneId ?? "(none)"}`);

  // ─── Step 1: read current Azure verification states ───────────────────────
  console.log("\n──── 1. Current Azure verification states ────");
  const before = await checkDomainVerificationStatus(
    p.resourceGroup as string,
    p.ecsName as string,
    p.azureDomainName as string
  );
  if (!before.ok) {
    console.error("  checkDomainVerificationStatus failed:", before.error);
  } else {
    console.log("  domain :", before.data.states.domain);
    console.log("  spf    :", before.data.states.spf);
    console.log("  dkim   :", before.data.states.dkim);
    console.log("  dkim2  :", before.data.states.dkim2);
    console.log("  verified:", before.data.verified);
  }

  // ─── Step 2: fix Cloudflare DNS records ───────────────────────────────────
  if (zoneId && p.verificationRecords) {
    console.log("\n──── 2. Ensuring Cloudflare DNS records (dedup SPF etc) ────");
    const cfResult = await addAzureVerificationRecords(
      zoneId,
      p.azureDomainName as string,
      p.verificationRecords as unknown as AzureVerificationRecords
    );
    if (!cfResult.success) {
      console.error("  Cloudflare update failed:", cfResult.error);
    } else {
      console.log("  Cloudflare DNS records OK");
    }
  } else {
    console.warn("  Skipping Cloudflare — no zone ID or verification records");
  }

  // ─── Step 3: re-trigger Azure domain verification ────────────────────────
  console.log("\n──── 3. Re-triggering Azure domain verification ────");
  console.log("  (calling initiateDomainVerification — this may take 30–90s)");
  const initResult = await initiateDomainVerification(
    p.resourceGroup as string,
    p.ecsName as string,
    p.azureDomainName as string
  );
  if (!initResult.ok) {
    console.error("  initiateDomainVerification failed:", initResult.error);
  } else {
    console.log("  Verification triggered OK");
  }

  // ─── Step 4: read updated states ─────────────────────────────────────────
  console.log("\n──── 4. Updated Azure verification states ────");
  const after = await checkDomainVerificationStatus(
    p.resourceGroup as string,
    p.ecsName as string,
    p.azureDomainName as string
  );
  if (!after.ok) {
    console.error("  checkDomainVerificationStatus failed:", after.error);
  } else {
    console.log("  domain :", after.data.states.domain);
    console.log("  spf    :", after.data.states.spf);
    console.log("  dkim   :", after.data.states.dkim);
    console.log("  dkim2  :", after.data.states.dkim2);
    console.log("  verified:", after.data.verified);
  }

  // ─── Verdict ──────────────────────────────────────────────────────────────
  console.log("\n──── Verdict ────");
  if (after.ok && after.data.verified) {
    console.log("  ALL VERIFIED  — run the trigger script again to advance past VERIFYING_DOMAIN");
  } else if (after.ok) {
    const s = after.data.states;
    const stuck = Object.entries(s).filter(([, v]) => v !== "Verified").map(([k, v]) => `${k}=${v}`).join(", ");
    console.log(`  Still pending: ${stuck}`);
    console.log("  Wait 1–2 minutes for DNS propagation and re-run this script.");
  }

  await prisma.$disconnect();
}

main().catch(console.error);
