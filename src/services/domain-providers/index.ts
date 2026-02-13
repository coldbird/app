import type { DomainProviderType } from "@/prisma/enums";
import type { DomainRegistrarProvider } from "./types";
import { godaddyProvider } from "./godaddy.provider";

// ─── Provider Factory ───────────────────────────────────────────────────────

const PROVIDERS: Record<string, DomainRegistrarProvider> = {
  GODADDY: godaddyProvider,
};

/**
 * Returns the domain registrar provider implementation for a given type.
 * Throws if the provider type is not yet supported.
 */
export function getRegistrarProvider(type: DomainProviderType): DomainRegistrarProvider {
  const provider = PROVIDERS[type];
  if (!provider) {
    throw new Error(`Domain provider "${type}" is not yet supported.`);
  }
  return provider;
}
