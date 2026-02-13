import type { ActionResult } from "@/types";

// ─── Domain Registrar Provider Interface ────────────────────────────────────

/**
 * Abstraction for domain registrar APIs (GoDaddy, Porkbun, Spaceship, etc.).
 * Each provider implements this interface to enable:
 *  - Credential validation
 *  - Domain lookup
 *  - Nameserver management
 */
export interface DomainRegistrarProvider {
  /** Validate that the API credentials are working */
  validateCredentials(apiKey: string, apiSecret: string): Promise<ActionResult>;

  /** List all domain names in the account */
  listDomains(apiKey: string, apiSecret: string): Promise<ActionResult<string[]>>;

  /** Check if a specific domain exists in the account */
  checkDomainExists(apiKey: string, apiSecret: string, domain: string): Promise<ActionResult<boolean>>;

  /** Update nameservers for a domain */
  updateNameservers(
    apiKey: string,
    apiSecret: string,
    domain: string,
    nameservers: string[],
  ): Promise<ActionResult>;

  /** Get current nameservers for a domain */
  getNameservers(apiKey: string, apiSecret: string, domain: string): Promise<ActionResult<string[]>>;
}
