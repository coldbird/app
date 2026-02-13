import type { ActionResult } from "@/types";
import type { DomainProviderType } from "@/prisma/enums";
import {
  findDomainProviderById,
  findActiveDomainProviders,
  createDomainProvider,
  updateDomainProvider,
  deleteDomainProvider,
} from "@/repositories/domain-provider.repository";
import { getRegistrarProvider } from "@/services/domain-providers";

// ─── Domain Provider CRUD ───────────────────────────────────────────────────

export async function addDomainProvider(
  userId: string,
  data: {
    name: string;
    type: DomainProviderType;
    apiKey: string;
    apiSecret: string;
  },
): Promise<ActionResult> {
  const provider = getRegistrarProvider(data.type);
  const validation = await provider.validateCredentials(data.apiKey, data.apiSecret);
  if (!validation.success) {
    return { success: false, error: validation.error ?? "Credential validation failed." };
  }

  await createDomainProvider({
    ...data,
    userId,
    status: "ACTIVE" as const,
    lastValidatedAt: new Date(),
  });

  return { success: true };
}

export async function editDomainProvider(
  id: string,
  userId: string,
  data: { name?: string; apiKey?: string; apiSecret?: string },
): Promise<ActionResult> {
  const existing = await findDomainProviderById(id, userId);
  if (!existing) {
    return { success: false, error: "Domain provider not found." };
  }

  // Re-validate credentials if either key or secret changed
  if (data.apiKey || data.apiSecret) {
    const newKey = data.apiKey ?? existing.apiKey;
    const newSecret = data.apiSecret ?? existing.apiSecret;
    const provider = getRegistrarProvider(existing.type);
    const validation = await provider.validateCredentials(newKey, newSecret);
    if (!validation.success) {
      return { success: false, error: validation.error ?? "Credential validation failed." };
    }
  }

  await updateDomainProvider(id, {
    ...data,
    status: "ACTIVE" as const,
    lastValidatedAt: new Date(),
  });

  return { success: true };
}

export async function removeDomainProvider(
  id: string,
  userId: string,
): Promise<ActionResult> {
  const existing = await findDomainProviderById(id, userId);
  if (!existing) {
    return { success: false, error: "Domain provider not found." };
  }

  await deleteDomainProvider(id);
  return { success: true };
}

export async function revalidateDomainProvider(
  id: string,
  userId: string,
): Promise<ActionResult> {
  const existing = await findDomainProviderById(id, userId);
  if (!existing) {
    return { success: false, error: "Domain provider not found." };
  }

  const provider = getRegistrarProvider(existing.type);
  const validation = await provider.validateCredentials(existing.apiKey, existing.apiSecret);

  await updateDomainProvider(id, {
    status: validation.success ? ("ACTIVE" as const) : ("INVALID" as const),
    lastValidatedAt: new Date(),
  });

  if (!validation.success) {
    return { success: false, error: validation.error ?? "Credentials are no longer valid." };
  }

  return { success: true };
}

// ─── Domain Lookup & Auto-NS ────────────────────────────────────────────────

interface ProviderMatch {
  readonly providerId: string;
  readonly providerType: DomainProviderType;
  readonly providerName: string;
}

/**
 * Search all active domain providers to find which one owns a given domain.
 * Returns the first matching provider or null.
 */
export async function findDomainAtProvider(
  userId: string,
  domainName: string,
): Promise<ActionResult<ProviderMatch | null>> {
  const providers = await findActiveDomainProviders(userId);
  if (providers.length === 0) {
    return { success: true, data: null };
  }

  for (const dp of providers) {
    const registrar = getRegistrarProvider(dp.type);
    const result = await registrar.checkDomainExists(dp.apiKey, dp.apiSecret, domainName);

    if (result.success && result.data === true) {
      return {
        success: true,
        data: {
          providerId: dp.id,
          providerType: dp.type,
          providerName: dp.name,
        },
      };
    }
  }

  return { success: true, data: null };
}

/**
 * Automatically update nameservers for a domain via any connected provider.
 * Loops through active providers, finds the domain, and updates NS.
 */
export async function autoUpdateNameservers(
  userId: string,
  domainName: string,
  nameservers: string[],
): Promise<ActionResult<{ providerType: string; providerName: string }>> {
  const providers = await findActiveDomainProviders(userId);
  if (providers.length === 0) {
    return { success: false, error: "No active domain providers configured." };
  }

  for (const dp of providers) {
    const registrar = getRegistrarProvider(dp.type);

    // Check if domain is at this provider
    const checkResult = await registrar.checkDomainExists(dp.apiKey, dp.apiSecret, domainName);
    if (!checkResult.success || checkResult.data !== true) {
      continue; // domain not at this provider, try next
    }

    // Domain found — update nameservers
    const updateResult = await registrar.updateNameservers(
      dp.apiKey,
      dp.apiSecret,
      domainName,
      nameservers,
    );

    if (updateResult.success) {
      return {
        success: true,
        data: { providerType: dp.type, providerName: dp.name },
      };
    }

    // Update failed (e.g. 2FA protected domain) — return the error
    return { success: false, error: updateResult.error };
  }

  return { success: false, error: "Domain not found at any connected provider." };
}
