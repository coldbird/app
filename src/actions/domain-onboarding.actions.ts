"use server";

import type { ActionResult } from "@/types";
import { findDomainById, findDomainByName, createDomain, updateDomain } from "@/repositories/domain.repository";
import { findCustomerById } from "@/repositories/customer.repository";
import {
  addZoneToCloudflare,
  deleteZoneFromCloudflare,
  checkNameserversUpdated,
  addSpfRecord,
  addDmarcRecord,
  setupDomainRedirect,
  lookupExistingZone,
  checkDomainDnsRecords,
} from "@/services/cloudflare.service";
import { validateDomainExistsAction } from "@/actions/domain-validation.actions";
import { withAuth } from "@/actions/helpers";
import { autoUpdateNameservers } from "@/services/domain-provider.service";

// ─── Types ──────────────────────────────────────────────────────────────────

export interface OnboardingNameserverData {
  domainId: string;
  nameservers: string[];
  /** True when the domain already exists on Cloudflare — skip NS assignment & polling */
  alreadyOnCloudflare?: boolean;
  /** Existing zone ID when domain is already on Cloudflare */
  zoneId?: string;
  /** Whether DKIM records were found (only set when alreadyOnCloudflare) */
  dkim?: boolean;
  /** Whether MX records were found (only set when alreadyOnCloudflare) */
  mx?: boolean;
}

export interface NameserverCheckResult {
  updated: boolean;
  currentNameservers: string[];
}

// ─── Step 1: Validate domain & create DB record ────────────────────────────

/**
 * Validates that the domain exists (DNS), is not already registered,
 * then creates a Domain record in the database.
 */
export async function onboardingStartAction(
  customerId: string,
  domainName: string,
): Promise<ActionResult<{ domainId: string }>> {
  return withAuth(async (userId) => {
    // Validate customer exists and belongs to user
    const customer = await findCustomerById(customerId, userId);
    if (!customer) {
      return { success: false, error: "Customer not found." };
    }

    // Clean domain
    const cleaned = domainName.trim().toLowerCase().replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    if (!cleaned) {
      return { success: false, error: "Domain name is required." };
    }

    // Check domain not already in our DB
    const existing = await findDomainByName(cleaned);
    if (existing) {
      return { success: false, error: "This domain is already registered in the system." };
    }

    // Validate domain actually exists (DNS)
    const dnsCheck = await validateDomainExistsAction(cleaned);
    if (!dnsCheck.success) {
      return { success: false, error: dnsCheck.error ?? "Domain does not exist." };
    }

    // Create domain record in DB
    const domain = await createDomain({ name: cleaned, customerId });

    return { success: true, data: { domainId: domain.id } };
  });
}

// ─── Step 2: Get nameservers from Cloudflare ───────────────────────────────

/**
 * Adds domain to Cloudflare to get assigned nameservers,
 * then immediately deletes the zone, and saves nameservers to DB.
 *
 * If the domain already exists on Cloudflare:
 *  - Skips the zone delete (keep the existing zone)
 *  - Checks for DKIM + MX records
 *  - Returns alreadyOnCloudflare=true so the wizard can skip to finalization
 */
export async function onboardingGetNameserversAction(
  domainId: string,
  domainName: string,
): Promise<ActionResult<OnboardingNameserverData>> {
  // ── Check if the domain already exists on Cloudflare ──
  const existingZone = await lookupExistingZone(domainName);

  if (existingZone) {
    // Domain is already on Cloudflare — skip the create / delete dance
    const { zoneId, nameservers } = existingZone;

    // Check for existing DKIM + MX records
    let dkim = false;
    let mx = false;
    const dnsCheck = await checkDomainDnsRecords(zoneId);
    if (dnsCheck.success && dnsCheck.data) {
      dkim = dnsCheck.data.dkim;
      mx = dnsCheck.data.mx;
    }

    // Save zone info to the domain record — mark as ACTIVE since NS is already on CF
    await updateDomain(domainId, {
      assignedNameservers: nameservers,
      cloudflareZoneId: zoneId,
      nameserverStatus: "ACTIVE" as const,
      dkimConfigured: dkim,
    });

    return {
      success: true,
      data: {
        domainId,
        nameservers,
        alreadyOnCloudflare: true,
        zoneId,
        dkim,
        mx,
      },
    };
  }

  // ── Domain NOT on Cloudflare — normal flow ──

  // Step A: Add to Cloudflare
  const addResult = await addZoneToCloudflare(domainName);
  if (!addResult.success || !addResult.data) {
    return { success: false, error: addResult.error ?? "Failed to get nameservers from Cloudflare." };
  }

  const { zoneId, nameservers } = addResult.data;

  // Step B: Delete zone immediately (we just needed the nameservers)
  await deleteZoneFromCloudflare(zoneId);

  // Step C: Save assigned nameservers to the domain record
  await updateDomain(domainId, {
    assignedNameservers: nameservers,
    nameserverStatus: "NS_ASSIGNED" as const,
  });

  return {
    success: true,
    data: { domainId, nameservers },
  };
}

// ─── Step 3: Poll nameserver propagation ────────────────────────────────────

/**
 * Checks if the domain's live nameservers match the expected Cloudflare nameservers.
 * Called repeatedly (polling) from the client.
 */
export async function onboardingCheckNameserversAction(
  domainName: string,
  expectedNameservers: string[],
): Promise<ActionResult<NameserverCheckResult>> {
  const result = await checkNameserversUpdated(domainName, expectedNameservers);
  if (!result.success || !result.data) {
    return { success: false, error: "Failed to check nameservers." };
  }

  return {
    success: true,
    data: result.data,
  };
}

// ─── Step 4: Finalize — re-add to Cloudflare and save zone ID ──────────────

/**
 * Re-adds the domain to Cloudflare (permanently this time),
 * adds SPF record, sets up redirect to customer's primary domain,
 * saves the zone ID, and marks nameserver status as ACTIVE.
 *
 * When the domain already had a zone on Cloudflare (cloudflareZoneId already saved),
 * skips zone creation and goes straight to adding SPF, DMARC, and redirect.
 */
export async function onboardingFinalizeAction(
  domainId: string,
  domainName: string,
): Promise<ActionResult> {
  return withAuth(async (userId) => {
    // Look up the domain to get customerId → customer's primaryDomain
    const domain = await findDomainById(domainId, userId);
    if (!domain) {
      return { success: false, error: "Domain not found." };
    }

    const customer = await findCustomerById(domain.customerId, userId);
    if (!customer) {
      return { success: false, error: "Customer not found." };
    }

    let zoneId: string;

    if (domain.cloudflareZoneId) {
      // Domain already had a zone on Cloudflare (fast-path for existing CF domains)
      zoneId = domain.cloudflareZoneId;
    } else {
      // Add back to Cloudflare (permanently)
      const addResult = await addZoneToCloudflare(domainName);
      if (!addResult.success || !addResult.data) {
        await updateDomain(domainId, { nameserverStatus: "FAILED" as const });
        return { success: false, error: addResult.error ?? "Failed to re-add domain to Cloudflare." };
      }
      zoneId = addResult.data.zoneId;
    }

    // Add SPF record
    const spfResult = await addSpfRecord(zoneId, domainName);
    if (!spfResult.success) {
      // Non-fatal — log but continue
      console.warn(`[onboarding] SPF record failed for ${domainName}: ${spfResult.error}`);
    }

    // Add DMARC record
    const dmarcResult = await addDmarcRecord(zoneId, domainName);
    if (!dmarcResult.success) {
      // Non-fatal — log but continue
      console.warn(`[onboarding] DMARC record failed for ${domainName}: ${dmarcResult.error}`);
    }

    // Set up redirect to customer's primary domain (if they have one)
    if (customer.primaryDomain) {
      const redirectResult = await setupDomainRedirect(zoneId, domainName, customer.primaryDomain);
      if (!redirectResult.success) {
        // Non-fatal — log but continue
        console.warn(`[onboarding] Redirect setup failed for ${domainName}: ${redirectResult.error}`);
      }
    }

    // Save zone ID, mark DNS records as configured, and set nameserver status
    await updateDomain(domainId, {
      cloudflareZoneId: zoneId,
      nameserverStatus: "ACTIVE" as const,
      dnsStatus: "VERIFIED" as const,
      spfConfigured: spfResult.success,
      dmarcConfigured: dmarcResult.success,
    });

    return { success: true };
  });
}

// ─── Auto-update Nameservers via Domain Provider ────────────────────────────

/**
 * Attempts to automatically update nameservers for a domain via a connected
 * domain registrar provider (e.g. GoDaddy). Loops through all active providers,
 * finds the domain, and updates nameservers if found.
 *
 * Returns the provider info on success, or an error if the domain
 * was not found at any provider or the update failed.
 */
export async function onboardingAutoUpdateNameserversAction(
  domainName: string,
  nameservers: string[],
): Promise<ActionResult<{ providerType: string; providerName: string }>> {
  return withAuth(async (userId) => {
    return autoUpdateNameservers(userId, domainName, nameservers);
  });
}
