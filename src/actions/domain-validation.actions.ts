"use server";

import dns from "dns/promises";
import type { ActionResult } from "@/types";

/**
 * Validates that a domain exists by checking DNS records.
 * Returns success if the domain resolves (has NS, A, or AAAA records).
 */
export async function validateDomainExistsAction(
  domain: string,
): Promise<ActionResult<{ valid: boolean }>> {
  const cleaned = domain.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");

  if (!cleaned || !/^[a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+$/.test(cleaned)) {
    return { success: false, error: "Invalid domain format." };
  }

  try {
    // Try NS records first (most reliable for domain existence)
    await dns.resolveNs(cleaned);
    return { success: true, data: { valid: true } };
  } catch {
    // Fallback: try resolving A/AAAA
    try {
      await dns.resolve(cleaned);
      return { success: true, data: { valid: true } };
    } catch {
      return { success: false, error: "Domain does not exist or has no DNS records." };
    }
  }
}
