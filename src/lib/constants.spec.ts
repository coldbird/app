import { describe, it, expect, jest, afterEach } from "@jest/globals";
import {
  AUTH_ROUTES,
  PUBLIC_ROUTES,
  DEFAULT_LOGIN_REDIRECT,
  DASHBOARD_ROUTES,
  instantlyAuthHeaders,
  ACTIVE_MAILBOX_STATUSES,
  MONITORED_MAILBOX_STATUSES,
  INSTANTLY_BASE_URL,
  ADMIN_ROUTE,
  WEBHOOK_ROUTES,
  WEBHOOK_BASE_URL,
} from "@/lib/constants";

describe("constants", () => {
  // ── instantlyAuthHeaders ──────────────────────────────────────────
  describe("instantlyAuthHeaders", () => {
    it("returns Bearer authorization header with the given API key", () => {
      const result = instantlyAuthHeaders("test-key-123");
      expect(result).toEqual({
        headers: { Authorization: "Bearer test-key-123" },
      });
    });

    it("works with an empty string API key", () => {
      const result = instantlyAuthHeaders("");
      expect(result.headers.Authorization).toBe("Bearer ");
    });
  });

  // ── AUTH_ROUTES ───────────────────────────────────────────────────
  describe("AUTH_ROUTES", () => {
    it("contains expected authentication route keys", () => {
      expect(AUTH_ROUTES).toHaveProperty("LOGIN");
      expect(AUTH_ROUTES).toHaveProperty("SIGNUP");
      expect(AUTH_ROUTES).toHaveProperty("FORGOT_PASSWORD");
      expect(AUTH_ROUTES).toHaveProperty("RESET_PASSWORD");
      expect(AUTH_ROUTES).toHaveProperty("VERIFY_EMAIL");
    });
  });

  // ── PUBLIC_ROUTES ─────────────────────────────────────────────────
  describe("PUBLIC_ROUTES", () => {
    it("includes all AUTH_ROUTES values", () => {
      for (const route of Object.values(AUTH_ROUTES)) {
        expect(PUBLIC_ROUTES).toContain(route);
      }
    });

    it("includes the admin route", () => {
      expect(PUBLIC_ROUTES).toContain("/admin");
    });

    it("includes webhook and cron API routes", () => {
      expect(PUBLIC_ROUTES).toContain("/api/webhooks");
      expect(PUBLIC_ROUTES).toContain("/api/cron");
    });
  });

  // ── DEFAULT_LOGIN_REDIRECT ────────────────────────────────────────
  it("DEFAULT_LOGIN_REDIRECT points to /dashboard", () => {
    expect(DEFAULT_LOGIN_REDIRECT).toBe("/dashboard");
  });

  // ── DASHBOARD_ROUTES ──────────────────────────────────────────────
  describe("DASHBOARD_ROUTES", () => {
    it("has all expected keys", () => {
      const expectedKeys = [
        "HOME",
        "CUSTOMERS",
        "DOMAINS",
        "DOMAIN_PROVIDERS",
        "PROFILES",
        "MAILBOXES",
        "SEQUENCERS",
        "WARMUP_STRATEGIES",
        "TAGS",
        "BOOKINGS",
        "REPLY",
        "ANALYTICS",
        "SETTINGS",
        "ACCOUNT",
      ];
      for (const key of expectedKeys) {
        expect(DASHBOARD_ROUTES).toHaveProperty(key);
      }
    });

    it("HOME route points to /dashboard", () => {
      expect(DASHBOARD_ROUTES.HOME).toBe("/dashboard");
    });
  });

  // ── ACTIVE_MAILBOX_STATUSES ───────────────────────────────────────
  describe("ACTIVE_MAILBOX_STATUSES", () => {
    it("includes ACTIVE, WARMING, and CREATED", () => {
      expect(ACTIVE_MAILBOX_STATUSES).toContain("ACTIVE");
      expect(ACTIVE_MAILBOX_STATUSES).toContain("WARMING");
      expect(ACTIVE_MAILBOX_STATUSES).toContain("CREATED");
    });
  });

  // ── MONITORED_MAILBOX_STATUSES ────────────────────────────────────
  describe("MONITORED_MAILBOX_STATUSES", () => {
    it("includes ACTIVE and WARMING", () => {
      expect(MONITORED_MAILBOX_STATUSES).toContain("ACTIVE");
      expect(MONITORED_MAILBOX_STATUSES).toContain("WARMING");
    });

    it("does not include CREATED", () => {
      expect(MONITORED_MAILBOX_STATUSES).not.toContain("CREATED");
    });
  });

  // ── Scalar constants ──────────────────────────────────────────────
  it("INSTANTLY_BASE_URL points to the v2 API", () => {
    expect(INSTANTLY_BASE_URL).toBe("https://api.instantly.ai/api/v2");
  });

  it("ADMIN_ROUTE is /admin", () => {
    expect(ADMIN_ROUTE).toBe("/admin");
  });

  it("WEBHOOK_ROUTES contains INSTANTLY route", () => {
    expect(WEBHOOK_ROUTES.INSTANTLY).toBe("/api/webhooks/instantly");
  });

  // ── WEBHOOK_BASE_URL (env var ?? fallback) ────────────────────────
  describe("WEBHOOK_BASE_URL", () => {
    const origEnv = process.env.WEBHOOK_BASE_URL;

    afterEach(() => {
      if (origEnv !== undefined) {
        process.env.WEBHOOK_BASE_URL = origEnv;
      } else {
        delete process.env.WEBHOOK_BASE_URL;
      }
      jest.resetModules();
    });

    it("uses env var when WEBHOOK_BASE_URL is set", () => {
      jest.resetModules();
      process.env.WEBHOOK_BASE_URL = "https://custom.example.com";
       
      const c = require("@/lib/constants");
      expect(c.WEBHOOK_BASE_URL).toBe("https://custom.example.com");
    });

    it("falls back to default when env var is not set", () => {
      expect(WEBHOOK_BASE_URL).toBe(
        process.env.WEBHOOK_BASE_URL ?? "https://app.coldbirds.com",
      );
    });
  });

  // ── AUTH_TRUST_HOST ───────────────────────────────────────────────
  describe("AUTH_TRUST_HOST", () => {
    const origVal = process.env.AUTH_TRUST_HOST;

    afterEach(() => {
      if (origVal !== undefined) {
        process.env.AUTH_TRUST_HOST = origVal;
      } else {
        delete process.env.AUTH_TRUST_HOST;
      }
      jest.resetModules();
    });

    it("is true when AUTH_TRUST_HOST env var is 'true'", () => {
      jest.resetModules();
      process.env.AUTH_TRUST_HOST = "true";
      const c = require("@/lib/constants");
      expect(c.AUTH_TRUST_HOST).toBe(true);
    });

    it("is false when AUTH_TRUST_HOST env var is not set", () => {
      jest.resetModules();
      delete process.env.AUTH_TRUST_HOST;
      const c = require("@/lib/constants");
      expect(c.AUTH_TRUST_HOST).toBe(false);
    });
  });

  // ── AUTH_URL ──────────────────────────────────────────────────────
  describe("AUTH_URL", () => {
    const origVal = process.env.AUTH_URL;

    afterEach(() => {
      if (origVal !== undefined) {
        process.env.AUTH_URL = origVal;
      } else {
        delete process.env.AUTH_URL;
      }
      jest.resetModules();
    });

    it("uses AUTH_URL env var when set", () => {
      jest.resetModules();
      process.env.AUTH_URL = "https://staging.coldbirds.com";
      const c = require("@/lib/constants");
      expect(c.AUTH_URL).toBe("https://staging.coldbirds.com");
    });

    it("falls back to app.coldbirds.com when AUTH_URL is not set", () => {
      jest.resetModules();
      delete process.env.AUTH_URL;
      const c = require("@/lib/constants");
      expect(c.AUTH_URL).toBe("https://app.coldbirds.com");
    });
  });
});
