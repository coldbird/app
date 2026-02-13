import Cloudflare from "cloudflare";
import dns from "dns/promises";
import type { ActionResult } from "@/types";
import { DNS_STATUS } from "@/types";
import { prisma } from "@/lib/db";
import { updateDomainDnsStatus } from "@/services/domain.service";
import { updateDomain } from "@/repositories/domain.repository";

// ─── Cloudflare Client (singleton) ──────────────────────────────────────────

function getClient(): Cloudflare | null {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!apiToken) return null;
  return new Cloudflare({ apiToken });
}

function getAccountId(): string | null {
  return process.env.CLOUDFLARE_ACCOUNT_ID ?? null;
}

// ─── Zone Management ────────────────────────────────────────────────────────

/**
 * Adds a domain to Cloudflare and returns the zone info with assigned nameservers.
 */
export async function addZoneToCloudflare(
  domainName: string,
): Promise<ActionResult<{ zoneId: string; nameservers: string[] }>> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  const accountId = getAccountId();
  if (!accountId) return { success: false, error: "Cloudflare Account ID is not configured." };

  try {
    const zone = await cf.zones.create({
      account: { id: accountId },
      name: domainName,
      type: "full",
    });

    if (!zone.id) {
      return { success: false, error: "Failed to create Cloudflare zone." };
    }

    return {
      success: true,
      data: {
        zoneId: zone.id,
        nameservers: zone.name_servers ?? [],
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add domain to Cloudflare.";
    return { success: false, error: message };
  }
}

/**
 * Deletes a zone from Cloudflare by zone ID.
 */
export async function deleteZoneFromCloudflare(zoneId: string): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    await cf.zones.delete({ zone_id: zoneId });
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete Cloudflare zone.";
    return { success: false, error: message };
  }
}

/**
 * Checks if the domain's actual nameservers match the expected Cloudflare nameservers.
 * Uses DNS resolution, not Cloudflare API, so it checks the live state.
 */
export async function checkNameserversUpdated(
  domainName: string,
  expectedNameservers: string[],
): Promise<ActionResult<{ updated: boolean; currentNameservers: string[] }>> {
  try {
    const nsRecords = await dns.resolveNs(domainName);
    const currentNs = nsRecords.map((ns) => ns.toLowerCase().replace(/\.$/, "")).sort();
    const expectedNs = expectedNameservers.map((ns) => ns.toLowerCase().replace(/\.$/, "")).sort();

    // Check if all expected nameservers are present in current
    const updated = expectedNs.every((ns) => currentNs.includes(ns));

    return {
      success: true,
      data: { updated, currentNameservers: currentNs },
    };
  } catch {
    return {
      success: true,
      data: { updated: false, currentNameservers: [] },
    };
  }
}

// ─── DNS Record Creation ────────────────────────────────────────────────────

/**
 * Adds an SPF TXT record to a Cloudflare zone.
 */
export async function addSpfRecord(zoneId: string, domainName: string): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    await cf.dns.records.create({
      zone_id: zoneId,
      type: "TXT",
      name: domainName,
      content: "v=spf1 include:_spf.google.com ~all",
      ttl: 1, // automatic
    });
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create SPF record.";
    return { success: false, error: message };
  }
}

/**
 * Adds a DMARC TXT record to a Cloudflare zone.
 */
export async function addDmarcRecord(zoneId: string, domainName: string): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    await cf.dns.records.create({
      zone_id: zoneId,
      type: "TXT",
      name: `_dmarc.${domainName}`,
      content: `v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@${domainName}; ruf=mailto:dmarc@${domainName}`,
      ttl: 1, // automatic
    });
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create DMARC record.";
    return { success: false, error: message };
  }
}

/**
 * Sets up a 302 redirect from this domain to a target (primary) domain.
 * Creates:
 *   1. A record for root → 192.0.2.1 (proxied) — so Cloudflare can intercept
 *   2. CNAME for www → root domain (proxied)
 *   3. Redirect Rule added to the zone's dynamic redirect ruleset (302)
 */
export async function setupDomainRedirect(
  zoneId: string,
  domainName: string,
  targetDomain: string,
): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    // 1. A record for root → 192.0.2.1 (proxied so CF handles it)
    try {
      await cf.dns.records.create({
        zone_id: zoneId,
        type: "A",
        name: domainName,
        content: "192.0.2.1",
        proxied: true,
        ttl: 1,
      });
    } catch {
      // Record may already exist — ignore
    }

    // 2. CNAME for www → root (proxied)
    try {
      await cf.dns.records.create({
        zone_id: zoneId,
        type: "CNAME",
        name: `www.${domainName}`,
        content: domainName,
        proxied: true,
        ttl: 1,
      });
    } catch {
      // Record may already exist — ignore
    }

    // 3. Set redirect rule via phases.update (idempotent PUT).
    //    This replaces the entire http_request_dynamic_redirect phase ruleset.
    //    Since each domain has its own zone, we only need our redirect rule.
    await cf.rulesets.phases.update("http_request_dynamic_redirect", {
      zone_id: zoneId,
      rules: [
        {
          action: "redirect",
          expression: `(http.host eq "${domainName}") or (http.host eq "www.${domainName}")`,
          description: `Redirect ${domainName} to ${targetDomain}`,
          enabled: true,
          action_parameters: {
            from_value: {
              target_url: { value: `https://${targetDomain}` },
              status_code: 302,
              preserve_query_string: true,
            },
          },
        },
      ],
    });

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to set up domain redirect.";
    return { success: false, error: message };
  }
}

// ─── Zone Lookup ────────────────────────────────────────────────────────────

export async function lookupZoneId(domainName: string): Promise<string | null> {
  const cf = getClient();
  if (!cf) return null;

  try {
    const zones = await cf.zones.list({ name: domainName, status: "active" });
    const first = zones.result?.[0];
    return first?.id ?? null;
  } catch {
    return null;
  }
}

/**
 * Looks up an existing Cloudflare zone for the domain (any status: active, pending, etc.).
 * Returns zone ID, nameservers, and status — or null if the domain isn't on Cloudflare.
 */
export async function lookupExistingZone(
  domainName: string,
): Promise<{ zoneId: string; nameservers: string[]; status: string } | null> {
  const cf = getClient();
  if (!cf) return null;

  try {
    // Search without status filter to find zones in any state
    const zones = await cf.zones.list({ name: domainName });
    const first = zones.result?.[0];
    if (!first?.id) return null;

    return {
      zoneId: first.id,
      nameservers: first.name_servers ?? [],
      status: first.status ?? "unknown",
    };
  } catch {
    return null;
  }
}

// ─── DNS Record Helpers ─────────────────────────────────────────────────────

interface DnsRecord {
  readonly type: string;
  readonly name: string;
  readonly content: string;
}

function hasSpf(records: readonly DnsRecord[]): boolean {
  return records.some((r) => r.type === "TXT" && r.content.includes("v=spf1"));
}

function hasDkim(records: readonly DnsRecord[]): boolean {
  return (
    records.some(
      (r) => r.type === "TXT" && r.name.includes("._domainkey.") && r.content.includes("DKIM"),
    ) ||
    records.some((r) => r.type === "CNAME" && r.name.includes("._domainkey."))
  );
}

function hasDmarc(records: readonly DnsRecord[]): boolean {
  return records.some(
    (r) => r.type === "TXT" && r.name.startsWith("_dmarc.") && r.content.includes("v=DMARC1"),
  );
}

function hasMx(records: readonly DnsRecord[]): boolean {
  return records.some((r) => r.type === "MX");
}

// ─── Domain DNS Record Check (DKIM + MX) ───────────────────────────────────

export async function checkDomainDnsRecords(
  zoneId: string,
): Promise<ActionResult<{ dkim: boolean; mx: boolean }>> {
  const cf = getClient();
  if (!cf) {
    return { success: false, error: "Cloudflare API token is not configured." };
  }

  try {
    const response = await cf.dns.records.list({ zone_id: zoneId, per_page: 100 });
    const records = (response.result ?? []) as unknown as DnsRecord[];

    const dkim = hasDkim(records);
    const mx = hasMx(records);

    return { success: true, data: { dkim, mx } };
  } catch {
    return { success: false, error: "Failed to fetch DNS records from Cloudflare." };
  }
}

// ─── Domain DNS Verification ────────────────────────────────────────────────

export async function verifyDomainDns(domainId: string): Promise<ActionResult> {
  const domain = await prisma.domain.findUnique({
    where: { id: domainId },
    include: { customer: { select: { id: true, primaryDomain: true } } },
  });
  if (!domain) {
    return { success: false, error: "Domain not found." };
  }

  // ── Pre-check: verify nameservers are still pointing to Cloudflare ──
  if (domain.assignedNameservers && domain.assignedNameservers.length > 0) {
    const nsCheck = await checkNameserversUpdated(domain.name, domain.assignedNameservers);
    if (nsCheck.success && nsCheck.data && !nsCheck.data.updated) {
      // NS no longer correct — revert status so user can resume onboarding
      await updateDomain(domainId, { nameserverStatus: "NS_ASSIGNED" as const });
      return {
        success: false,
        error: "Nameservers are no longer pointing to Cloudflare. Please resume onboarding to fix nameservers.",
      };
    }
  }

  const cf = getClient();
  if (!cf) {
    return { success: false, error: "Cloudflare API token is not configured." };
  }

  const zoneId = domain.cloudflareZoneId || (await lookupZoneId(domain.name));
  if (!zoneId) {
    await updateDomainDnsStatus(domainId, DNS_STATUS.FAILED, false, false, false);
    return { success: false, error: "Could not find Cloudflare zone for this domain." };
  }

  try {
    const response = await cf.dns.records.list({ zone_id: zoneId, per_page: 100 });
    const records = (response.result ?? []) as unknown as DnsRecord[];

    let spf = hasSpf(records);
    const dkim = hasDkim(records);
    let dmarc = hasDmarc(records);

    // Upsert SPF if missing
    if (!spf) {
      const spfResult = await addSpfRecord(zoneId, domain.name);
      if (spfResult.success) spf = true;
      else console.warn(`[verifyDns] SPF upsert failed for ${domain.name}: ${spfResult.error}`);
    }

    // Upsert DMARC if missing
    if (!dmarc) {
      const dmarcResult = await addDmarcRecord(zoneId, domain.name);
      if (dmarcResult.success) dmarc = true;
      else console.warn(`[verifyDns] DMARC upsert failed for ${domain.name}: ${dmarcResult.error}`);
    }

    // Set up redirect if customer has a primary domain and this isn't the primary
    const customer = domain.customer;
    if (customer?.primaryDomain && customer.primaryDomain !== domain.name) {
      const redirectResult = await setupDomainRedirect(zoneId, domain.name, customer.primaryDomain);
      if (!redirectResult.success) {
        console.warn(`[verifyDns] Redirect setup failed for ${domain.name}: ${redirectResult.error}`);
      }
    }

    const allPassed = spf && dkim && dmarc;
    const status = (spf && dmarc) ? DNS_STATUS.VERIFIED : DNS_STATUS.PENDING;

    await updateDomainDnsStatus(domainId, status, spf, dkim, dmarc);

    return { success: true, data: { spf, dkim, dmarc, zoneId } as unknown as void };
  } catch {
    await updateDomainDnsStatus(domainId, DNS_STATUS.FAILED, false, false, false);
    return { success: false, error: "Failed to fetch DNS records from Cloudflare." };
  }
}
