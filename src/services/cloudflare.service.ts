import Cloudflare from "cloudflare";
import dns from "dns/promises";
import { DNS_STATUS, type ActionResult } from "@/types";
import { prisma } from "@/lib/db";
import { updateDomainDnsStatus } from "@/services/domain.service";
import { updateDomain } from "@/repositories/domain.repository";
import type { AzureVerificationRecords } from "@/lib/azure-communication";
import type { StalwartDnsRecord } from "@/lib/stalwart-zone-parser";
import { STALWART_HOST } from "@/lib/constants";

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

    const status = (spf && dmarc) ? DNS_STATUS.VERIFIED : DNS_STATUS.PENDING;

    await updateDomainDnsStatus(domainId, status, spf, dkim, dmarc);

    return { success: true, data: { spf, dkim, dmarc, zoneId } as unknown as void };
  } catch {
    await updateDomainDnsStatus(domainId, DNS_STATUS.FAILED, false, false, false);
    return { success: false, error: "Failed to fetch DNS records from Cloudflare." };
  }
}

// ─── Azure Verification Records ─────────────────────────────────────────────

/**
 * Adds all DNS records required for a coldInfra (Azure) domain:
 *   – Domain ownership TXT
 *   – DKIM1 CNAME
 *   – DKIM2 CNAME
 *   – SPF TXT
 *   – DMARC TXT
 *
 * All operations are idempotent: each record is only created if a record with
 * the same type + name does not already exist in the zone.
 */
export async function addAzureVerificationRecords(
  zoneId: string,
  domainName: string,
  verificationRecords: AzureVerificationRecords
): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  // Cloudflare's API sometimes returns TXT record content wrapped in double-quotes.
  // Strip them before any comparison to avoid false "record not found / needs update" errors.
  const stripQuotes = (s: string): string =>
    s.startsWith('"') && s.endsWith('"') ? s.slice(1, -1) : s;

  try {
    const existing = await cf.dns.records.list({ zone_id: zoneId, per_page: 500 });
    const existingRecords = (existing.result ?? []) as Array<{
      id: string;
      type: string;
      name: string;
      content: string;
    }>;

    // Normalize DNS record names: Cloudflare may return FQDNs with/without trailing dot;
    // "@" is shorthand for the zone apex.
    const apexNorm = domainName.toLowerCase();
    const normalizeName = (n: string): string => {
      const s = n.toLowerCase().replace(/\.$/, "").trim();
      return s === "@" ? apexNorm : s;
    };

    // TXT: skip only if the exact same content already exists (multiple TXT records at the same
    //      name are valid — SPF, ms-domain-verification, google-site-verification can coexist).
    // CNAME: DKIM CNAMEs are handled explicitly below (upsert, not skip).
    //        All other CNAMEs: skip if any A/AAAA/CNAME already exists at that host.
    const wouldConflict = (type: string, name: string, content: string): boolean => {
      const nameNorm = normalizeName(name);
      if (type === "TXT") {
        return existingRecords.some(
          (r) => r.type === "TXT" && normalizeName(r.name) === nameNorm && stripQuotes(r.content) === content,
        );
      }
      if (type === "CNAME") {
        return existingRecords.some(
          (r) => ["A", "AAAA", "CNAME"].includes(r.type) && normalizeName(r.name) === nameNorm,
        );
      }
      return existingRecords.some((r) => r.type === type && normalizeName(r.name) === nameNorm);
    };

    const targetSpf = `v=spf1 include:spf.protection.outlook.com -all`;

    // Records to create (only if they don't already exist)
    const toCreate: Array<{
      type: "TXT" | "CNAME" | "MX";
      name: string;
      content: string;
      priority?: number;
    }> = [
      {
        type: "TXT",
        name: verificationRecords.domainTxtName,
        content: verificationRecords.domainTxtValue,
      },
      {
        type: "TXT",
        name: `_dmarc.${domainName}`,
        content: `v=DMARC1; p=reject; pct=100; rua=mailto:dmarc@${domainName}; ruf=mailto:dmarc@${domainName}`,
      },
    ];

    // ── SPF: exactly one TXT starting with "v=spf1" is valid per RFC 7208.
    // Strip quotes when matching because CF sometimes returns `"v=spf1 ..."`.
    // Keep the first match, delete all others, then update if its content differs.
    const allSpfRecords = existingRecords.filter(
      (r) =>
        r.type === "TXT" &&
        normalizeName(r.name) === apexNorm &&
        stripQuotes(r.content).startsWith("v=spf1"),
    );

    if (allSpfRecords.length === 0) {
      toCreate.push({ type: "TXT", name: domainName, content: targetSpf });
    } else {
      // Prefer keeping the record whose content already matches the target
      const exactMatchIdx = allSpfRecords.findIndex((r) => stripQuotes(r.content) === targetSpf);
      const keepIdx = exactMatchIdx >= 0 ? exactMatchIdx : 0;
      const keep = allSpfRecords[keepIdx];
      const duplicates = allSpfRecords.filter((_, i) => i !== keepIdx);

      for (const dup of duplicates) {
        await cf.dns.records.delete(dup.id, { zone_id: zoneId });
      }
      if (stripQuotes(keep.content) !== targetSpf) {
        await cf.dns.records.update(keep.id, {
          zone_id: zoneId,
          type: "TXT",
          name: domainName,
          content: targetSpf,
          ttl: 1,
        });
      }
    }

    // ── DKIM CNAMEs: upsert — update if pointing to wrong target, create if missing.
    // Cloudflare rejects creating a duplicate CNAME so we must update the existing one.
    for (const [dkimName, dkimValue] of [
      [verificationRecords.dkim1Name, verificationRecords.dkim1Value],
      [verificationRecords.dkim2Name, verificationRecords.dkim2Value],
    ] as const) {
      const nameNorm = normalizeName(dkimName);
      const existingCname = existingRecords.find(
        (r) => r.type === "CNAME" && normalizeName(r.name) === nameNorm,
      );

      if (existingCname) {
        // Already exists — update only if pointing to the wrong target
        if (existingCname.content.toLowerCase().replace(/\.$/, "") !== dkimValue.toLowerCase().replace(/\.$/, "")) {
          await cf.dns.records.update(existingCname.id, {
            zone_id: zoneId,
            type: "CNAME",
            name: dkimName,
            content: dkimValue,
            ttl: 1,
          });
        }
      } else {
        // No CNAME at this name — add to create list
        // (also guard against A/AAAA conflicts — wouldConflict for non-CNAME existing records)
        const hasConflict = existingRecords.some(
          (r) => ["A", "AAAA"].includes(r.type) && normalizeName(r.name) === nameNorm,
        );
        if (!hasConflict) {
          toCreate.push({ type: "CNAME", name: dkimName, content: dkimValue });
        }
      }
    }

    // MX: exactly one MX at the apex pointing to Stalwart. Delete extras, update if wrong.
    // Guard: skip MX management entirely when STALWART_HOST is empty or unresolvable.
    // An empty value would cause us to overwrite a correct MX record with invalid content,
    // triggering Cloudflare error 9009 even though the existing record is fine.
    const mxTarget = STALWART_HOST.trim();
    if (mxTarget) {
      const stalwartHostNorm = mxTarget.toLowerCase().replace(/\.$/, "");
      const allMxRecords = existingRecords.filter(
        (r) => r.type === "MX" && normalizeName(r.name) === apexNorm,
      );

      if (allMxRecords.length === 0) {
        toCreate.push({ type: "MX", name: domainName, content: mxTarget, priority: 10 });
      } else {
        const [keepMx, ...dupMx] = allMxRecords;
        for (const dup of dupMx) {
          await cf.dns.records.delete(dup.id, { zone_id: zoneId });
        }
        if (keepMx.content.toLowerCase().replace(/\.$/, "") !== stalwartHostNorm) {
          await cf.dns.records.update(keepMx.id, {
            zone_id: zoneId,
            type: "MX",
            name: domainName,
            content: mxTarget,
            priority: 10,
            ttl: 1,
          });
        }
      }
    }

    for (const record of toCreate) {
      if (wouldConflict(record.type, record.name, record.content)) continue;
      try {
        await cf.dns.records.create({
          zone_id: zoneId,
          type: record.type,
          name: record.name,
          content: record.content,
          ttl: 1,
          ...(record.priority !== undefined ? { priority: record.priority } : {}),
        });
      } catch (createErr) {
        // 81053 = "A, AAAA, or CNAME record with that host already exists"
        // Treat as idempotent — the record is already there.
        const msg = createErr instanceof Error ? createErr.message : String(createErr);
        if (!msg.includes("81053")) throw createErr;
      }
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to add Azure verification records.";
    return { success: false, error: message };
  }
}

// ─── Stalwart-issued DNS sync ──────────────────────────────────────────────

interface CfRecord {
  id: string;
  type: string;
  name: string;
  content: string;
  priority?: number;
}

function normalizeHost(s: string): string {
  return s.toLowerCase().replace(/\.$/, "").trim();
}

/**
 * Returns a stable identity key for a record so we can correlate Stalwart's
 * desired record with an existing Cloudflare record.
 *   - DKIM TXT (under `*._domainkey.*`): keyed by (type, name)
 *   - SPF TXT (apex, starts `v=spf1`):    keyed by (type, name, "v=spf1")
 *   - DMARC TXT (`_dmarc.*`):             keyed by (type, name, "v=DMARC1")
 *   - Generic TXT:                        keyed by (type, name, content)
 *   - MX, CNAME:                          keyed by (type, name)
 */
function recordKey(rec: { type: string; name: string; content: string }): string {
  const name = normalizeHost(rec.name);
  if (rec.type === "TXT") {
    if (name.includes("._domainkey.")) return `TXT|${name}|DKIM`;
    if (rec.content.startsWith("v=spf1")) return `TXT|${name}|SPF`;
    if (rec.content.startsWith("v=DMARC1")) return `TXT|${name}|DMARC`;
    return `TXT|${name}|${rec.content}`;
  }
  return `${rec.type}|${name}`;
}

/**
 * Syncs Stalwart-issued DNS records into a Cloudflare zone (idempotent) and
 * confirms the records are readable via a follow-up zone list.
 *
 * Only the records relevant to mail (TXT, MX, CNAME) are written.  Existing
 * records that match by `recordKey` are updated in place when content or
 * priority differs; unmatched records are created.  Cloudflare-side rules
 * about uniqueness (one CNAME per host, one SPF TXT per apex, etc.) are
 * respected because the key collapses semantic duplicates.
 *
 * Returns `verified: true` only if every desired record is present in the
 * post-sync read-back with matching content.  Missing or mismatched records
 * are listed by name in `missing`.
 */
export async function syncStalwartDnsRecords(
  zoneId: string,
  records: readonly StalwartDnsRecord[],
): Promise<ActionResult<{ verified: boolean; missing: string[] }>> {
  const cf = getClient();
  if (!cf) {
    return { success: false, error: "Cloudflare API token is not configured." };
  }
  if (records.length === 0) {
    return { success: true, data: { verified: true, missing: [] } };
  }

  try {
    const initialList = await cf.dns.records.list({ zone_id: zoneId, per_page: 500 });
    const existing = (initialList.result ?? []) as unknown as CfRecord[];
    const existingByKey = new Map<string, CfRecord>();
    for (const r of existing) {
      existingByKey.set(recordKey({ ...r, name: normalizeHost(r.name) }), r);
    }

    for (const desired of records) {
      const desiredContent =
        desired.type === "CNAME" || desired.type === "MX"
          ? normalizeHost(desired.content)
          : desired.content;
      const key = recordKey(desired);
      const existingRec = existingByKey.get(key);

      const payload = {
        zone_id: zoneId,
        type: desired.type,
        name: desired.name,
        content: desiredContent,
        ttl: 1,
        ...(desired.type === "MX" ? { priority: desired.priority } : {}),
      } as const;

      if (!existingRec) {
        await cf.dns.records.create(payload);
        continue;
      }

      const currentContent =
        desired.type === "CNAME" || desired.type === "MX"
          ? normalizeHost(existingRec.content)
          : existingRec.content;
      const contentDiffers = currentContent !== desiredContent;
      const priorityDiffers =
        desired.type === "MX" && existingRec.priority !== desired.priority;

      if (contentDiffers || priorityDiffers) {
        await cf.dns.records.update(existingRec.id, payload);
      }
    }

    // ── Verify via read-back ─────────────────────────────────────────────
    const after = await cf.dns.records.list({ zone_id: zoneId, per_page: 500 });
    const afterList = (after.result ?? []) as unknown as CfRecord[];
    const afterByKey = new Map<string, CfRecord>();
    for (const r of afterList) {
      afterByKey.set(recordKey({ ...r, name: normalizeHost(r.name) }), r);
    }

    const missing: string[] = [];
    for (const desired of records) {
      const got = afterByKey.get(recordKey(desired));
      const desiredContent =
        desired.type === "CNAME" || desired.type === "MX"
          ? normalizeHost(desired.content)
          : desired.content;
      const gotContent = got
        ? desired.type === "CNAME" || desired.type === "MX"
          ? normalizeHost(got.content)
          : got.content
        : null;
      if (!got || gotContent !== desiredContent) {
        missing.push(`${desired.type} ${desired.name}`);
      }
    }

    return { success: true, data: { verified: missing.length === 0, missing } };
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to sync DNS records to Cloudflare.";
    return { success: false, error: message };
  }
}
