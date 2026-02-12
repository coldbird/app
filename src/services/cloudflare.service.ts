import Cloudflare from "cloudflare";
import type { ActionResult } from "@/types";
import { DNS_STATUS } from "@/types";
import { findDomainById } from "@/repositories/domain.repository";
import { updateDomainDnsStatus } from "@/services/domain.service";

// ─── Cloudflare Client (singleton) ──────────────────────────────────────────

function getClient(): Cloudflare | null {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!apiToken) return null;
  return new Cloudflare({ apiToken });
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

// ─── Domain DNS Verification ────────────────────────────────────────────────

export async function verifyDomainDns(domainId: string): Promise<ActionResult> {
  const domain = await findDomainById(domainId);
  if (!domain) {
    return { success: false, error: "Domain not found." };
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

    const spf = hasSpf(records);
    const dkim = hasDkim(records);
    const dmarc = hasDmarc(records);
    const allPassed = spf && dkim && dmarc;
    const status = allPassed ? DNS_STATUS.VERIFIED : DNS_STATUS.PENDING;

    await updateDomainDnsStatus(domainId, status, spf, dkim, dmarc);

    return { success: true, data: { spf, dkim, dmarc, zoneId } as unknown as void };
  } catch {
    await updateDomainDnsStatus(domainId, DNS_STATUS.FAILED, false, false, false);
    return { success: false, error: "Failed to fetch DNS records from Cloudflare." };
  }
}
