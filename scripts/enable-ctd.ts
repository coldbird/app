/**
 * Enable Custom Tracking Domain (CTD) for a mailbox on Instantly.
 *
 * Steps:
 * 1. Check CTD status on Instantly for the domain
 * 2. If CNAME not set — create it on Cloudflare
 * 3. PATCH the account on Instantly with tracking domain fields
 *
 * Usage:
 *   npx tsx scripts/enable-ctd.ts mohammad@guavatreessoftech.online
 */

import Cloudflare from "cloudflare";
import axios from "axios";
import dotEnv from 'dotenv'

dotEnv.config();

// ── Config ──────────────────────────────────────────────────────────────────

const INSTANTLY_API_KEY = process.env.INSTANTLY_API_KEY!;
const CLOUDFLARE_API_TOKEN = process.env.CLOUDFLARE_API_TOKEN!;
const INSTANTLY_BASE = "https://api.instantly.ai/api/v2";
const CNAME_TARGET = "prox.itrackly.com";
const TRACKING_PREFIX = "coldbirds-instantly";

// ── Helpers ─────────────────────────────────────────────────────────────────

function authHeaders() {
  return { Authorization: `Bearer ${INSTANTLY_API_KEY}` };
}

function extractDomain(email: string): string {
  return email.split("@")[1]!;
}

function trackingDomain(emailDomain: string): string {
  return `${TRACKING_PREFIX}.${emailDomain}`;
}

// ── Step 1: Check CTD status on Instantly ───────────────────────────────────

async function checkCtdStatus(host: string) {
  console.log(`\n[1/3] Checking CTD status for host: ${host}`);
  const res = await axios.get(`${INSTANTLY_BASE}/accounts/ctd/status`, {
    params: { host },
    headers: authHeaders(),
  });
  console.log("  CTD status:", JSON.stringify(res.data));
  return res.data as { ssl: boolean; cname: boolean; host: string };
}

// ── Step 2: Create CNAME on Cloudflare ──────────────────────────────────────

async function ensureCnameOnCloudflare(zoneId: string, fqdn: string) {
  console.log(`\n[2/3] Ensuring CNAME: ${fqdn} → ${CNAME_TARGET}`);
  const cf = new Cloudflare({ apiToken: CLOUDFLARE_API_TOKEN });

  // Check if record already exists
  const existing = await cf.dns.records.list({ zone_id: zoneId, type: "CNAME", name: {contains: fqdn} });
  const records = (existing.result ?? []) as Array<{ id: string; name: string; content: string }>;
  const match = records.find((r) => r.name === fqdn);

  if (match) {
    console.log(`  CNAME already exists: ${match.name} → ${match.content}`);
    if (match.content !== CNAME_TARGET) {
      console.log(`  ⚠ Content mismatch! Expected ${CNAME_TARGET}, got ${match.content}`);
    }
    return;
  }

  // Create new CNAME
  const result = await cf.dns.records.create({
    zone_id: zoneId,
    type: "CNAME",
    name: fqdn,
    content: CNAME_TARGET,
    ttl: 1, // Auto
    proxied: false, // Must NOT be proxied
  });
  console.log(`  ✓ CNAME created: ${(result as { name: string }).name} → ${CNAME_TARGET}`);
}

// ── Step 3: PATCH account on Instantly ──────────────────────────────────────

async function waitForCnameVerification(ctdFqdn: string, maxAttempts = 10): Promise<boolean> {
  for (let i = 1; i <= maxAttempts; i++) {
    const status = await checkCtdStatus(ctdFqdn);
    if (status.cname) {
      console.log(`  ✓ CNAME verified by Instantly (attempt ${i})`);
      return true;
    }
    if (i < maxAttempts) {
      const waitSec = 3;
      console.log(`  Waiting ${waitSec}s for CNAME propagation (attempt ${i}/${maxAttempts})...`);
      await new Promise((r) => setTimeout(r, waitSec * 1000));
    }
  }
  return false;
}

async function patchAccountCtd(email: string, ctdName: string) {
  console.log(`\n[3/3] Patching account: ${email}`);
  const payload = {
    remove_tracking_domain: false,
    skip_cname_check: false,
    tracking_domain_status: "active",
    tracking_domain_name: ctdName,
    warmup: {
      advanced: {
        warm_ctd: true,
      },
    },
  };
  console.log("  Payload:", JSON.stringify(payload, null, 2));

  const res = await axios.patch(
    `${INSTANTLY_BASE}/accounts/${encodeURIComponent(email)}`,
    payload,
    { headers: { ...authHeaders(), "Content-Type": "application/json" } },
  );
  console.log("  Response status:", res.status);
  // Show relevant fields from response
  const data = res.data as Record<string, unknown>;
  console.log("  tracking_domain_name:", data.tracking_domain_name);
  console.log("  tracking_domain_status:", data.tracking_domain_status);
  console.log("  remove_tracking_domain:", data.remove_tracking_domain);
  const warmup = data.warmup as Record<string, unknown> | undefined;
  const advanced = warmup?.advanced as Record<string, unknown> | undefined;
  console.log("  warmup.advanced.warm_ctd:", advanced?.warm_ctd);
}

// ── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const email = process.argv[2];
  if (!email?.includes("@")) {
    console.error("Usage: npx tsx scripts/enable-ctd.ts <email>");
    process.exit(1);
  }

  if (!INSTANTLY_API_KEY) {
    console.error("Missing INSTANTLY_API_KEY env var");
    process.exit(1);
  }
  if (!CLOUDFLARE_API_TOKEN) {
    console.error("Missing CLOUDFLARE_API_TOKEN env var");
    process.exit(1);
  }

  const emailLower = email.toLowerCase();
  const emailDomain = extractDomain(emailLower);
  const ctdFqdn = trackingDomain(emailDomain);

  console.log("═══════════════════════════════════════════════════════");
  console.log(`Email:            ${emailLower}`);
  console.log(`Domain:           ${emailDomain}`);
  console.log(`Tracking domain:  ${ctdFqdn}`);
  console.log(`CNAME target:     ${CNAME_TARGET}`);
  console.log("═══════════════════════════════════════════════════════");

  // Step 1: Check CTD status
  const ctdStatus = await checkCtdStatus(ctdFqdn);

  // Step 2: Ensure CNAME on Cloudflare (even if Instantly says cname:true, ensure it's correct)
  // Look up zone ID from our DB
  const { prisma } = await import("../src/lib/db");
  const domain = await prisma.domain.findFirst({ where: { name: emailDomain } });
  if (!domain?.cloudflareZoneId) {
    console.error(`\n✗ Domain "${emailDomain}" not found in DB or missing cloudflareZoneId`);
    process.exit(1);
  }

  if (!ctdStatus.cname) {
    await ensureCnameOnCloudflare(domain.cloudflareZoneId, ctdFqdn);

    // Wait for Instantly to verify the CNAME before patching
    console.log("\n[2b] Waiting for Instantly to verify CNAME...");
    const verified = await waitForCnameVerification(ctdFqdn);
    if (!verified) {
      console.error("\n✗ CNAME not verified by Instantly after max attempts. Try again shortly.");
      process.exit(1);
    }
  } else {
    console.log("\n[2/3] CNAME already verified by Instantly — skipping Cloudflare");
  }

  // Step 3: Patch account on Instantly
  await patchAccountCtd(emailLower, ctdFqdn);

  // Verify: re-check CTD status
  console.log("\n── Verifying ──");
  const finalStatus = await checkCtdStatus(ctdFqdn);
  console.log("\n═══════════════════════════════════════════════════════");
  if (finalStatus.cname && finalStatus.ssl) {
    console.log("✓ CTD fully active (CNAME + SSL verified)");
  } else if (finalStatus.cname) {
    console.log("◐ CNAME verified, SSL pending (may take a few minutes)");
  } else {
    console.log("✗ CNAME not yet verified — DNS may still be propagating");
  }
  console.log("═══════════════════════════════════════════════════════");

  await prisma.$disconnect();
}

main().catch((err) => {
  console.error("\n✗ Error:", err.response?.data ?? err.message);
  process.exit(1);
});
