import type { ActionResult } from "@/types";
import { DNS_STATUS } from "@/types";
import { findDomainById } from "@/repositories/domain.repository";
import { updateDomainDnsStatus } from "@/services/domain.service";

const CF_API_BASE = "https://api.cloudflare.com/client/v4";

interface CfDnsRecord {
  type: string;
  name: string;
  content: string;
}

async function cfFetch<T>(path: string): Promise<T | null> {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!apiToken) return null;

  const res = await fetch(`${CF_API_BASE}${path}`, {
    headers: {
      Authorization: `Bearer ${apiToken}`,
      "Content-Type": "application/json",
    },
  });

  if (!res.ok) return null;

  const json = await res.json();
  return json.result as T;
}

export async function lookupZoneId(domainName: string): Promise<string | null> {
  const zones = await cfFetch<{ id: string }[]>(`/zones?name=${domainName}&status=active`);
  if (!zones || zones.length === 0) return null;
  return zones[0].id;
}

export async function verifyDomainDns(domainId: string): Promise<ActionResult> {
  const domain = await findDomainById(domainId);
  if (!domain) {
    return { success: false, error: "Domain not found." };
  }

  const zoneId = domain.cloudflareZoneId || (await lookupZoneId(domain.name));
  if (!zoneId) {
    await updateDomainDnsStatus(domainId, DNS_STATUS.FAILED, false, false, false);
    return { success: false, error: "Could not find Cloudflare zone for this domain." };
  }

  const records = await cfFetch<CfDnsRecord[]>(`/zones/${zoneId}/dns_records?per_page=100`);
  if (!records) {
    await updateDomainDnsStatus(domainId, DNS_STATUS.FAILED, false, false, false);
    return { success: false, error: "Failed to fetch DNS records from Cloudflare." };
  }

  const spf = records.some(
    (r) => r.type === "TXT" && r.content.includes("v=spf1"),
  );
  const dkim = records.some(
    (r) => r.type === "TXT" && r.name.includes("._domainkey.") && r.content.includes("DKIM"),
  ) || records.some(
    (r) => r.type === "CNAME" && r.name.includes("._domainkey."),
  );
  const dmarc = records.some(
    (r) => r.type === "TXT" && r.name.startsWith("_dmarc.") && r.content.includes("v=DMARC1"),
  );

  const allPassed = spf && dkim && dmarc;
  const status = allPassed ? DNS_STATUS.VERIFIED : DNS_STATUS.PENDING;

  await updateDomainDnsStatus(domainId, status, spf, dkim, dmarc);

  return { success: true, data: { spf, dkim, dmarc, zoneId } as unknown as void };
}
