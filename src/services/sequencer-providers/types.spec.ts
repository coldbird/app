/**
 * Sequencer Provider Types Tests — Interface contract validation
 * Domain Provider Types Tests — Interface contract validation
 *
 * These files define TypeScript interfaces (no runtime Zod schemas), but they DO export
 * constant values and interface shape requirements that we can validate structurally.
 * We test that any runtime exports exist and mock implementations satisfy the interfaces.
 */

import { describe, it, expect } from "@jest/globals";
import type {
  WarmupConfig,
  AddMailboxResult,
  ProviderWarmupStatus,
  WarmupAnalyticsEntry,
  ProviderAccountInfo,
  ProviderWebhook,
  SequencerProvider,
} from "@/services/sequencer-providers/types";
import type {
  DomainRegistrarProvider,
} from "@/services/domain-providers/types";

// ─── WarmupConfig Structure ─────────────────────────────────────────────────

describe("WarmupConfig interface contract", () => {
  it("should accept a valid WarmupConfig object", () => {
    const config: WarmupConfig = {
      dailyWarmupLimit: 20,
      incrementPerDay: 2,
      disableSlowRamp: false,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 50,
      replyRate: 30,
      spamProtection: 50,
      markImportant: 50,
    };

    expect(config.dailyWarmupLimit).toBe(20);
    expect(config.incrementPerDay).toBe(2);
    expect(config.disableSlowRamp).toBe(false);
    expect(config.weekdaysOnly).toBe(false);
    expect(config.readEmulation).toBe(true);
    expect(config.warmCustomTrackingDomain).toBe(false);
    expect(config.openRate).toBe(50);
    expect(config.replyRate).toBe(30);
    expect(config.spamProtection).toBe(50);
    expect(config.markImportant).toBe(50);
  });

  it("should accept WarmupConfig with optional warmupTags", () => {
    const config: WarmupConfig = {
      dailyWarmupLimit: 10,
      incrementPerDay: 1,
      disableSlowRamp: true,
      weekdaysOnly: true,
      readEmulation: false,
      warmCustomTrackingDomain: true,
      openRate: 80,
      replyRate: 40,
      spamProtection: 60,
      markImportant: 70,
      warmupTags: ["tag1", "tag2"],
    };

    expect(config.warmupTags).toEqual(["tag1", "tag2"]);
  });

  it("should accept WarmupConfig without warmupTags", () => {
    const config: WarmupConfig = {
      dailyWarmupLimit: 10,
      incrementPerDay: 1,
      disableSlowRamp: false,
      weekdaysOnly: false,
      readEmulation: false,
      warmCustomTrackingDomain: false,
      openRate: 50,
      replyRate: 50,
      spamProtection: 50,
      markImportant: 50,
    };

    expect(config.warmupTags).toBeUndefined();
  });
});

// ─── AddMailboxResult Structure ─────────────────────────────────────────────

describe("AddMailboxResult interface contract", () => {
  it("should accept minimal AddMailboxResult", () => {
    const result: AddMailboxResult = {
      providerAccountId: "acc_123",
    };

    expect(result.providerAccountId).toBe("acc_123");
    expect(result.alreadyExisted).toBeUndefined();
    expect(result.warmupStatus).toBeUndefined();
    expect(result.inaccessible).toBeUndefined();
  });

  it("should accept AddMailboxResult with all optional fields", () => {
    const result: AddMailboxResult = {
      providerAccountId: "acc_123",
      alreadyExisted: true,
      warmupStatus: 1,
      inaccessible: false,
    };

    expect(result.alreadyExisted).toBe(true);
    expect(result.warmupStatus).toBe(1);
    expect(result.inaccessible).toBe(false);
  });
});

// ─── ProviderWarmupStatus Structure ─────────────────────────────────────────

describe("ProviderWarmupStatus interface contract", () => {
  it("should accept WARMING status", () => {
    const status: ProviderWarmupStatus = { status: "WARMING" };
    expect(status.status).toBe("WARMING");
  });

  it("should accept WARMED status", () => {
    const status: ProviderWarmupStatus = { status: "WARMED" };
    expect(status.status).toBe("WARMED");
  });

  it("should accept PAUSED status", () => {
    const status: ProviderWarmupStatus = { status: "PAUSED" };
    expect(status.status).toBe("PAUSED");
  });

  it("should accept FAILED status", () => {
    const status: ProviderWarmupStatus = { status: "FAILED" };
    expect(status.status).toBe("FAILED");
  });
});

// ─── WarmupAnalyticsEntry Structure ─────────────────────────────────────────

describe("WarmupAnalyticsEntry interface contract", () => {
  it("should accept a valid entry", () => {
    const entry: WarmupAnalyticsEntry = {
      email: "test@example.com",
      date: "2026-02-20",
      sent: 15,
      landed_inbox: 12,
      landed_spam: 2,
      replied: 3,
      health_score: 85,
    };

    expect(entry.email).toBe("test@example.com");
    expect(entry.sent).toBe(15);
    expect(entry.landed_inbox).toBe(12);
    expect(entry.landed_spam).toBe(2);
    expect(entry.replied).toBe(3);
    expect(entry.health_score).toBe(85);
  });

  it("should compute derived metrics correctly from analytics entry", () => {
    const entry: WarmupAnalyticsEntry = {
      email: "test@example.com",
      date: "2026-02-20",
      sent: 100,
      landed_inbox: 80,
      landed_spam: 15,
      replied: 5,
      health_score: 80,
    };

    const inboxRate = entry.sent > 0 ? entry.landed_inbox / entry.sent : 0;
    const spamRate = entry.sent > 0 ? entry.landed_spam / entry.sent : 0;

    expect(inboxRate).toBe(0.8);
    expect(spamRate).toBe(0.15);
  });
});

// ─── ProviderAccountInfo Structure ──────────────────────────────────────────

describe("ProviderAccountInfo interface contract", () => {
  it("should accept minimal account info", () => {
    const info: ProviderAccountInfo = {
      email: "test@example.com",
      status: 1,
      warmup_status: 1,
      warmup_score: null,
      daily_limit: null,
    };

    expect(info.email).toBe("test@example.com");
    expect(info.warmup_score).toBeNull();
    expect(info.daily_limit).toBeNull();
  });

  it("should accept full account info with warmup details", () => {
    const info: ProviderAccountInfo = {
      email: "test@example.com",
      status: 1,
      warmup_status: 1,
      warmup_score: 85,
      daily_limit: 50,
      enable_slow_ramp: true,
      warmup_tag: "tag1",
      warmup: {
        limit: 50,
        reply_rate: 30,
        increment: "2",
        advanced: {
          open_rate: 50,
          spam_protection_rate: 60,
          mark_important_rate: 40,
          warm_custom_tracking_domain: true,
          weekday_only: false,
          read_emulation: true,
        },
      },
    };

    expect(info.warmup_score).toBe(85);
    expect(info.warmup?.advanced?.open_rate).toBe(50);
    expect(info.warmup?.advanced?.read_emulation).toBe(true);
  });
});

// ─── ProviderWebhook Structure ──────────────────────────────────────────────

describe("ProviderWebhook interface contract", () => {
  it("should accept minimal webhook", () => {
    const wh: ProviderWebhook = {
      id: "wh_1",
      target_hook_url: "https://example.com/webhook",
      event_type: null,
      name: null,
      status: null,
    };

    expect(wh.id).toBe("wh_1");
    expect(wh.event_type).toBeNull();
  });

  it("should accept full webhook info", () => {
    const wh: ProviderWebhook = {
      id: "wh_1",
      target_hook_url: "https://example.com/webhook",
      event_type: "account_error",
      name: "ColdBirds Monitor",
      status: 1,
    };

    expect(wh.event_type).toBe("account_error");
    expect(wh.name).toBe("ColdBirds Monitor");
    expect(wh.status).toBe(1);
  });
});

// ─── SequencerProvider Interface Mock ───────────────────────────────────────

describe("SequencerProvider interface contract", () => {
  it("should be satisfiable by a full mock implementation", () => {
    const mockProvider: SequencerProvider = {
      trackingSubdomain: "coldbird-instantly",
      trackingCnameTarget: "prox.itrackly.com",
      validateApiKey: async () => ({ success: true }),
      addMailbox: async () => ({ success: true, data: { providerAccountId: "acc_1" } }),
      removeMailbox: async () => ({ success: true }),
      getAccount: async () => ({
        success: true,
        data: {
          email: "test@example.com",
          status: 1,
          warmup_status: 1,
          warmup_score: null,
          daily_limit: null,
        },
      }),
      updateAccount: async () => ({ success: true }),
      startWarmup: async () => ({ success: true }),
      updateWarmupSettings: async () => ({ success: true }),
      pauseWarmup: async () => ({ success: true }),
      getWarmupStatus: async () => ({ success: true, data: { status: "WARMING" } }),
      getWarmupAnalytics: async () => ({ success: true, data: [] }),
      registerWebhook: async () => ({
        success: true,
        data: { id: "wh_1", target_hook_url: "https://example.com", event_type: null, name: null, status: null },
      }),
      listWebhooks: async () => ({ success: true, data: [] }),
      deleteWebhook: async () => ({ success: true }),
    };

    expect(mockProvider.trackingSubdomain).toBe("coldbird-instantly");
    expect(mockProvider.trackingCnameTarget).toBe("prox.itrackly.com");
    expect(typeof mockProvider.validateApiKey).toBe("function");
    expect(typeof mockProvider.addMailbox).toBe("function");
    expect(typeof mockProvider.removeMailbox).toBe("function");
    expect(typeof mockProvider.getAccount).toBe("function");
    expect(typeof mockProvider.updateAccount).toBe("function");
    expect(typeof mockProvider.startWarmup).toBe("function");
    expect(typeof mockProvider.updateWarmupSettings).toBe("function");
    expect(typeof mockProvider.pauseWarmup).toBe("function");
    expect(typeof mockProvider.getWarmupStatus).toBe("function");
    expect(typeof mockProvider.getWarmupAnalytics).toBe("function");
    expect(typeof mockProvider.registerWebhook).toBe("function");
    expect(typeof mockProvider.listWebhooks).toBe("function");
    expect(typeof mockProvider.deleteWebhook).toBe("function");
  });

  it("should support error results from provider methods", async () => {
    const errorProvider: Pick<SequencerProvider, "validateApiKey" | "addMailbox"> = {
      validateApiKey: async () => ({ success: false, error: "Invalid API key" }),
      addMailbox: async () => ({ success: false, error: "Account already exists" }),
    };

    const v = await errorProvider.validateApiKey("bad-key");
    expect(v.success).toBe(false);
    expect(v.error).toBe("Invalid API key");

    const a = await errorProvider.addMailbox("key", "test@test.com", "John", "Doe");
    expect(a.success).toBe(false);
    expect(a.error).toBe("Account already exists");
  });
});

// ─── DomainRegistrarProvider Interface Mock ─────────────────────────────────

describe("DomainRegistrarProvider interface contract", () => {
  it("should be satisfiable by a full mock implementation", () => {
    const mockRegistrar: DomainRegistrarProvider = {
      validateCredentials: async () => ({ success: true }),
      listDomains: async () => ({ success: true, data: ["example.com", "test.com"] }),
      checkDomainExists: async () => ({ success: true, data: true }),
      updateNameservers: async () => ({ success: true }),
      getNameservers: async () => ({ success: true, data: ["ns1.example.com", "ns2.example.com"] }),
    };

    expect(typeof mockRegistrar.validateCredentials).toBe("function");
    expect(typeof mockRegistrar.listDomains).toBe("function");
    expect(typeof mockRegistrar.checkDomainExists).toBe("function");
    expect(typeof mockRegistrar.updateNameservers).toBe("function");
    expect(typeof mockRegistrar.getNameservers).toBe("function");
  });

  it("should return proper success results", async () => {
    const mockRegistrar: DomainRegistrarProvider = {
      validateCredentials: async () => ({ success: true }),
      listDomains: async () => ({ success: true, data: ["example.com"] }),
      checkDomainExists: async () => ({ success: true, data: true }),
      updateNameservers: async () => ({ success: true }),
      getNameservers: async () => ({ success: true, data: ["ns1.cf.com", "ns2.cf.com"] }),
    };

    const domains = await mockRegistrar.listDomains("key", "secret");
    expect(domains.success).toBe(true);
    expect(domains.data).toContain("example.com");

    const exists = await mockRegistrar.checkDomainExists("key", "secret", "example.com");
    expect(exists.data).toBe(true);

    const ns = await mockRegistrar.getNameservers("key", "secret", "example.com");
    expect(ns.data).toHaveLength(2);
  });

  it("should return error results on failure", async () => {
    const badRegistrar: DomainRegistrarProvider = {
      validateCredentials: async () => ({ success: false, error: "Bad credentials" }),
      listDomains: async () => ({ success: false, error: "Unauthorized" }),
      checkDomainExists: async () => ({ success: false, error: "Not found" }),
      updateNameservers: async () => ({ success: false, error: "API error" }),
      getNameservers: async () => ({ success: false, error: "Timeout" }),
    };

    const v = await badRegistrar.validateCredentials("bad", "bad");
    expect(v.success).toBe(false);
    expect(v.error).toBe("Bad credentials");
  });
});
