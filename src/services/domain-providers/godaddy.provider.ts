import type { ActionResult } from "@/types";
import type { DomainRegistrarProvider } from "./types";
import { http } from "@/lib/http";

// ─── GoDaddy API Configuration ──────────────────────────────────────────────

const GODADDY_BASE_URL = "https://api.godaddy.com";

function authHeaders(apiKey: string, apiSecret: string) {
  return {
    Authorization: `sso-key ${apiKey}:${apiSecret}`,
    Accept: "application/json",
    "Content-Type": "application/json",
  };
}

// ─── GoDaddy Domain Registrar Provider ──────────────────────────────────────

export const godaddyProvider: DomainRegistrarProvider = {
  async validateCredentials(apiKey, apiSecret): Promise<ActionResult> {
    try {
      const res = await http.get(`${GODADDY_BASE_URL}/v1/domains`, {
        headers: authHeaders(apiKey, apiSecret),
        params: { limit: 1 },
        validateStatus: () => true,
      });

      if (res.status === 200) {
        return { success: true };
      }

      if (res.status === 401) {
        return { success: false, error: "Invalid API key or secret." };
      }

      if (res.status === 403) {
        return { success: false, error: "API key lacks required permissions." };
      }

      return {
        success: false,
        error: `GoDaddy API returned HTTP ${res.status}. Please verify your production API key.`,
      };
    } catch {
      return { success: false, error: "Failed to connect to GoDaddy API." };
    }
  },

  async listDomains(apiKey, apiSecret): Promise<ActionResult<string[]>> {
    try {
      const res = await http.get(`${GODADDY_BASE_URL}/v1/domains`, {
        headers: authHeaders(apiKey, apiSecret),
        params: { limit: 999 },
        validateStatus: () => true,
      });

      if (res.status !== 200) {
        return { success: false, error: `GoDaddy API returned HTTP ${res.status}.` };
      }

      const domains = (res.data as Array<{ domain: string }>).map((d) => d.domain);
      return { success: true, data: domains };
    } catch {
      return { success: false, error: "Failed to list domains from GoDaddy." };
    }
  },

  async checkDomainExists(apiKey, apiSecret, domain): Promise<ActionResult<boolean>> {
    try {
      const res = await http.get(`${GODADDY_BASE_URL}/v1/domains/${domain}`, {
        headers: authHeaders(apiKey, apiSecret),
        validateStatus: () => true,
      });

      if (res.status === 200) {
        return { success: true, data: true };
      }

      if (res.status === 404) {
        return { success: true, data: false };
      }

      return { success: false, error: `GoDaddy API returned HTTP ${res.status}.` };
    } catch {
      return { success: false, error: "Failed to check domain at GoDaddy." };
    }
  },

  async updateNameservers(apiKey, apiSecret, domain, nameservers): Promise<ActionResult> {
    try {
      const res = await http.patch(
        `${GODADDY_BASE_URL}/v1/domains/${domain}`,
        { nameServers: nameservers },
        {
          headers: authHeaders(apiKey, apiSecret),
          validateStatus: () => true,
        },
      );

      if (res.status === 200 || res.status === 204) {
        return { success: true };
      }

      if (res.status === 409) {
        return {
          success: false,
          error: "This domain is protected and requires 2FA to update nameservers. Please update manually.",
        };
      }

      if (res.status === 422) {
        return {
          success: false,
          error: "GoDaddy rejected the nameserver update. At least two nameservers are required.",
        };
      }

      const body = res.data as { message?: string } | undefined;
      return {
        success: false,
        error: body?.message ?? `GoDaddy API returned HTTP ${res.status}.`,
      };
    } catch {
      return { success: false, error: "Failed to update nameservers at GoDaddy." };
    }
  },

  async getNameservers(apiKey, apiSecret, domain): Promise<ActionResult<string[]>> {
    try {
      const res = await http.get(`${GODADDY_BASE_URL}/v1/domains/${domain}`, {
        headers: authHeaders(apiKey, apiSecret),
        validateStatus: () => true,
      });

      if (res.status !== 200) {
        return { success: false, error: `GoDaddy API returned HTTP ${res.status}.` };
      }

      const data = res.data as { nameServers?: string[] };
      return { success: true, data: data.nameServers ?? [] };
    } catch {
      return { success: false, error: "Failed to get nameservers from GoDaddy." };
    }
  },
};
