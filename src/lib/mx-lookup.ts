/**
 * Server-side DNS MX record lookup + provider classification.
 * Uses Node.js built-in `dns/promises` — no extra npm package needed.
 */

import { resolveMx } from "node:dns/promises";

// ─── Provider constants ───────────────────────────────────────────────────────

export const MX_PROVIDER = {
  GOOGLE_WORKSPACE: "GOOGLE_WORKSPACE",
  MICROSOFT_365: "MICROSOFT_365",
  YAHOO: "YAHOO",
  PROTONMAIL: "PROTONMAIL",
  BARRACUDA: "BARRACUDA",
  MIMECAST: "MIMECAST",
  PROOFPOINT: "PROOFPOINT",
  AMAZON_SES: "AMAZON_SES",
  MAILGUN: "MAILGUN",
  CUSTOM: "CUSTOM",
  UNKNOWN: "UNKNOWN",
} as const;

export type MxProvider = (typeof MX_PROVIDER)[keyof typeof MX_PROVIDER];

// ─── Provider suffix rules (ordered by specificity) ─────────────────────────

const MX_RULES: readonly [suffix: string, provider: MxProvider][] = [
  ["aspmx.l.google.com", MX_PROVIDER.GOOGLE_WORKSPACE],
  ["googlemail.com", MX_PROVIDER.GOOGLE_WORKSPACE],
  ["google.com", MX_PROVIDER.GOOGLE_WORKSPACE],
  ["mail.protection.outlook.com", MX_PROVIDER.MICROSOFT_365],
  ["outlook.com", MX_PROVIDER.MICROSOFT_365],
  ["hotmail.com", MX_PROVIDER.MICROSOFT_365],
  ["microsoft.com", MX_PROVIDER.MICROSOFT_365],
  ["yahoodns.net", MX_PROVIDER.YAHOO],
  ["yahoo.com", MX_PROVIDER.YAHOO],
  ["protonmail.ch", MX_PROVIDER.PROTONMAIL],
  ["proton.me", MX_PROVIDER.PROTONMAIL],
  ["barracudanetworks.com", MX_PROVIDER.BARRACUDA],
  ["mimecast.com", MX_PROVIDER.MIMECAST],
  ["pphosted.com", MX_PROVIDER.PROOFPOINT],
  ["proofpoint.com", MX_PROVIDER.PROOFPOINT],
  ["amazonses.com", MX_PROVIDER.AMAZON_SES],
  ["mailgun.org", MX_PROVIDER.MAILGUN],
  ["sendgrid.net", MX_PROVIDER.CUSTOM],
  ["mailchannels.net", MX_PROVIDER.CUSTOM],
  ["zoho.com", MX_PROVIDER.CUSTOM],
] as const;

/**
 * Classify a single MX hostname into a provider constant.
 */
export function classifyMxProvider(mxHost: string): MxProvider {
  const host = mxHost.toLowerCase().replace(/\.$/, ""); // strip trailing dot
  for (const [suffix, provider] of MX_RULES) {
    if (host === suffix || host.endsWith(`.${suffix}`)) {
      return provider;
    }
  }
  return MX_PROVIDER.CUSTOM;
}

/**
 * Resolve MX records for a domain and return the primary host + provider.
 * Returns { mxHost: null, provider: "UNKNOWN" } on any DNS failure.
 */
export async function lookupDomainMx(
  domain: string,
): Promise<{ mxHost: string | null; provider: MxProvider }> {
  try {
    const records = await resolveMx(domain);
    if (records.length === 0) {
      return { mxHost: null, provider: MX_PROVIDER.UNKNOWN };
    }
    // Sort by priority (lowest = highest preference)
    records.sort((a, b) => a.priority - b.priority);
    const primary = records[0].exchange.replace(/\.$/, "");
    return { mxHost: primary, provider: classifyMxProvider(primary) };
  } catch {
    return { mxHost: null, provider: MX_PROVIDER.UNKNOWN };
  }
}

/**
 * Lookup MX records for multiple domains in parallel chunks.
 * Returns a map of domain → { mxHost, provider }.
 */
export async function lookupDomainsMx(
  domains: readonly string[],
  chunkSize = 10,
): Promise<Map<string, { mxHost: string | null; provider: MxProvider }>> {
  const unique = [...new Set(domains)];
  const results = new Map<string, { mxHost: string | null; provider: MxProvider }>();

  for (let i = 0; i < unique.length; i += chunkSize) {
    const chunk = unique.slice(i, i + chunkSize);
    const resolved = await Promise.all(chunk.map((d) => lookupDomainMx(d)));
    for (let j = 0; j < chunk.length; j++) {
      results.set(chunk[j], resolved[j]);
    }
  }

  return results;
}
