import Cloudflare from "cloudflare";
import type { ActionResult } from "@/types";
import type { DnsRecord, SecurityLevel } from "@/types/dns-record.types";

// ─── Cloudflare Client (reuse singleton pattern from cloudflare.service) ────

function getClient(): Cloudflare | null {
  const apiToken = process.env.CLOUDFLARE_API_TOKEN;
  if (!apiToken) return null;
  return new Cloudflare({ apiToken });
}

// ─── DNS Record CRUD ────────────────────────────────────────────────────────

export async function listAllDnsRecords(
  zoneId: string,
): Promise<ActionResult<DnsRecord[]>> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    const response = await cf.dns.records.list({ zone_id: zoneId, per_page: 500 });
    const records = (response.result ?? []) as unknown as Array<{
      id: string;
      type: string;
      name: string;
      content: string;
      ttl: number;
      proxied: boolean;
      priority?: number;
      locked?: boolean;
    }>;

    const mapped: DnsRecord[] = records.map((r) => ({
      id: r.id,
      type: r.type,
      name: r.name,
      content: r.content ?? "",
      ttl: r.ttl ?? 1,
      proxied: r.proxied ?? false,
      priority: r.priority,
      locked: r.locked,
    }));

    return { success: true, data: mapped };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to list DNS records.";
    return { success: false, error: message };
  }
}

export async function createCloudflareDnsRecord(
  zoneId: string,
  data: {
    type: string;
    name: string;
    content: string;
    ttl: number;
    proxied: boolean;
    priority?: number;
  },
): Promise<ActionResult<DnsRecord>> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    const params: Record<string, unknown> = {
      zone_id: zoneId,
      type: data.type,
      name: data.name,
      content: data.content,
      ttl: data.ttl,
    };

    // Only set proxied for proxyable types
    if (["A", "AAAA", "CNAME"].includes(data.type)) {
      params.proxied = data.proxied;
    }

    // Set priority for types that need it
    if (data.priority !== undefined && ["MX", "SRV", "URI"].includes(data.type)) {
      params.priority = data.priority;
    }

    const result = await cf.dns.records.create(params as unknown as Parameters<typeof cf.dns.records.create>[0]);
    const r = result as unknown as {
      id: string;
      type: string;
      name: string;
      content: string;
      ttl: number;
      proxied: boolean;
      priority?: number;
    };

    return {
      success: true,
      data: {
        id: r.id,
        type: r.type,
        name: r.name,
        content: r.content ?? "",
        ttl: r.ttl ?? 1,
        proxied: r.proxied ?? false,
        priority: r.priority,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to create DNS record.";
    return { success: false, error: message };
  }
}

export async function updateCloudflareDnsRecord(
  zoneId: string,
  recordId: string,
  data: {
    type: string;
    name: string;
    content: string;
    ttl: number;
    proxied: boolean;
    priority?: number;
  },
): Promise<ActionResult<DnsRecord>> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    const params: Record<string, unknown> = {
      zone_id: zoneId,
      type: data.type,
      name: data.name,
      content: data.content,
      ttl: data.ttl,
    };

    if (["A", "AAAA", "CNAME"].includes(data.type)) {
      params.proxied = data.proxied;
    }

    if (data.priority !== undefined && ["MX", "SRV", "URI"].includes(data.type)) {
      params.priority = data.priority;
    }

    const result = await cf.dns.records.update(recordId, params as unknown as Parameters<typeof cf.dns.records.update>[1]);
    const r = result as unknown as {
      id: string;
      type: string;
      name: string;
      content: string;
      ttl: number;
      proxied: boolean;
      priority?: number;
    };

    return {
      success: true,
      data: {
        id: r.id,
        type: r.type,
        name: r.name,
        content: r.content ?? "",
        ttl: r.ttl ?? 1,
        proxied: r.proxied ?? false,
        priority: r.priority,
      },
    };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to update DNS record.";
    return { success: false, error: message };
  }
}

export async function deleteCloudflareDnsRecord(
  zoneId: string,
  recordId: string,
): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    await cf.dns.records.delete(recordId, { zone_id: zoneId } as unknown as Parameters<typeof cf.dns.records.delete>[1]);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to delete DNS record.";
    return { success: false, error: message };
  }
}

// ─── Zone Security Level ────────────────────────────────────────────────────

export async function getZoneSecurityLevel(
  zoneId: string,
): Promise<ActionResult<{ level: SecurityLevel }>> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    const response = await cf.zones.settings.get("security_level", { zone_id: zoneId });
    const level = ((response as unknown as Record<string, unknown>).value ?? "medium") as SecurityLevel;
    return { success: true, data: { level } };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get security level.";
    return { success: false, error: message };
  }
}

export async function setZoneSecurityLevel(
  zoneId: string,
  level: SecurityLevel,
): Promise<ActionResult> {
  const cf = getClient();
  if (!cf) return { success: false, error: "Cloudflare API token is not configured." };

  try {
    await cf.zones.settings.edit("security_level", {
      zone_id: zoneId,
      value: level,
    } as unknown as Parameters<typeof cf.zones.settings.edit>[1]);
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to set security level.";
    return { success: false, error: message };
  }
}
