import type { ActionResult } from "@/types";
import type { WarmupConfig, SequencerProvider } from "./types";

/**
 * In-memory cache tracking which CNAME records have been ensured this process.
 * Keyed by tracking domain FQDN. Prevents redundant Cloudflare API calls during
 * batch operations (e.g. pushing strategy to 50 mailboxes on the same domain).
 */
const cnameEnsuredCache = new Set<string>();

/**
 * Ensures a CNAME record for the provider's tracking subdomain exists on Cloudflare.
 *
 * e.g. for Instantly + "example.com" → creates CNAME:
 *   coldbirds-instantly.example.com → prox.itrackly.com
 *
 * Idempotent: silently succeeds if the record already exists.
 * Returns an error only if the domain is not in our system or Cloudflare fails.
 */
async function ensureTrackingCname(
  provider: SequencerProvider,
  emailDomain: string,
): Promise<ActionResult> {
  const trackingFqdn = `${provider.trackingSubdomain}.${emailDomain}`;

  // Skip if already ensured this process lifetime
  if (cnameEnsuredCache.has(trackingFqdn.toLowerCase())) {
    return { success: true };
  }

  // Look up the domain in our DB to get the Cloudflare zone ID
  const { findDomainByName } = await import("@/repositories/domain.repository");
  const domain = await findDomainByName(emailDomain);
  if (!domain?.cloudflareZoneId) {
    return {
      success: false,
      error: `Cannot create tracking CNAME: domain "${emailDomain}" not found or missing Cloudflare zone.`,
    };
  }

  // Create CNAME record on Cloudflare
  const { createCloudflareDnsRecord } = await import("@/services/cloudflare-dns.service");
  const cnameResult = await createCloudflareDnsRecord(domain.cloudflareZoneId, {
    type: "CNAME",
    name: trackingFqdn,
    content: provider.trackingCnameTarget,
    ttl: 1, // Auto TTL
    proxied: false, // Must NOT be proxied — provider needs to resolve the CNAME directly
  });

  if (!cnameResult.success) {
    // Record already exists → that's fine, treat as success
    const isConflict = cnameResult.error?.includes("already exists")
      || cnameResult.error?.includes("81057")
      || cnameResult.error?.includes("81058");
    if (!isConflict) {
      return { success: false, error: `Failed to create tracking CNAME: ${cnameResult.error}` };
    }
    console.info(`[CTD] CNAME for ${trackingFqdn} already exists`);
  } else {
    console.info(`[CTD] Created CNAME ${trackingFqdn} → ${provider.trackingCnameTarget}`);
  }

  cnameEnsuredCache.add(trackingFqdn.toLowerCase());
  return { success: true };
}

/**
 * Silent guard for batch/automatic operations (strategy push, warmup start).
 *
 * If `warmCustomTrackingDomain` is true, ensures the CNAME exists on Cloudflare.
 * If the domain isn't on Cloudflare, silently forces CTD to false rather than
 * failing the entire batch operation.
 *
 * Returns an ActionResult with the (possibly modified) config as data and a
 * message describing what CTD work was done.
 */
export async function guardCtdConfig(
  config: WarmupConfig,
  provider: SequencerProvider,
  emailDomain: string,
): Promise<ActionResult<WarmupConfig>> {
  if (!config.warmCustomTrackingDomain) return { success: true, data: config };

  const result = await ensureTrackingCname(provider, emailDomain);
  if (result.success) {
    const fqdn = `${provider.trackingSubdomain}.${emailDomain}`;
    return {
      success: true,
      data: config,
      message: `CNAME ensured on Cloudflare — ${fqdn}. Verifying with provider…`,
    };
  }

  // Can't create CNAME (domain not on Cloudflare) — silently downgrade
  console.warn(`[CTD guard] ${result.error} — forcing warmCustomTrackingDomain to false`);
  return {
    success: true,
    data: { ...config, warmCustomTrackingDomain: false },
    message: `CTD skipped — ${result.error}`,
  };
}

/**
 * Strict guard for explicit user/admin actions.
 *
 * If `warmCustomTrackingDomain` is true, ensures the CNAME exists on Cloudflare.
 * Returns an error (instead of silently downgrading) if it can't be created.
 */
export async function enforceCtdConfig(
  config: WarmupConfig,
  provider: SequencerProvider,
  emailDomain: string,
): Promise<ActionResult<WarmupConfig>> {
  if (!config.warmCustomTrackingDomain) return { success: true, data: config };

  const result = await ensureTrackingCname(provider, emailDomain);
  if (!result.success) {
    return { success: false, error: result.error };
  }

  return { success: true, data: config };
}

/**
 * Extracts the root domain from an email address.
 * e.g. "user@mail.example.com" → "mail.example.com"
 */
export function extractEmailDomain(email: string): string {
  return email.split("@")[1] ?? "";
}
