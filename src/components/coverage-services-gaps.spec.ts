/**
 * coverage-services-gaps.spec.ts
 *
 * Targets remaining uncovered lines in service files:
 *
 * 1. cloudflare-dns.service.ts  L143-144  — priority branch in updateCloudflareDnsRecord (MX/SRV/URI)
 * 2. health-check-streaming.service.ts L74 — existing.mailboxes.push(mb) for same sequencer
 * 3. health-check.service.ts L215         — existing.mailboxes.push(mb) for same sequencer
 * 4. cloudflare.service.ts L370           — redirect when customer.primaryDomain !== domain.name
 * 5. instantly.provider.ts L315-317       — buildWarmupPayload with warmCustomTrackingDomain=false
 */

/* eslint-disable @typescript-eslint/no-require-imports */

import { describe, it, expect, jest, beforeEach, beforeAll } from "@jest/globals";

// ═══════════════════════════════════════════════════════════════════════════
// MOCKS
// ═══════════════════════════════════════════════════════════════════════════

// ── Prisma ──────────────────────────────────────────────────────────────
const mockPrisma = {
  domain: {
    findUnique: jest.fn<any>().mockResolvedValue(null),
    update: jest.fn<any>().mockResolvedValue({}),
  },
  mailbox: {
    findMany: jest.fn<any>().mockResolvedValue([]),
    count: jest.fn<any>().mockResolvedValue(0),
    update: jest.fn<any>().mockResolvedValue({}),
  },
  healthSnapshot: { createMany: jest.fn<any>().mockResolvedValue({ count: 0 }) },
  mailboxDailySummary: { upsert: jest.fn<any>().mockResolvedValue({}) },
  $queryRawUnsafe: jest.fn<any>().mockResolvedValue([]),
  $transaction: jest.fn<any>().mockImplementation(async (fn: any) => fn(mockPrisma)),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

// ── Cloudflare SDK ──────────────────────────────────────────────────────
const cfDnsRecordUpdateSpy = jest.fn<any>();
const cfDnsRecordListSpy = jest.fn<any>();
const cfDnsRecordCreateSpy = jest.fn<any>();
const cfRulesetsPhasesSpy = jest.fn<any>();
const cfZonesListSpy = jest.fn<any>();

jest.mock("cloudflare", () => {
  return jest.fn<any>().mockImplementation(() => ({
    dns: {
      records: {
        list: cfDnsRecordListSpy,
        create: cfDnsRecordCreateSpy,
        update: cfDnsRecordUpdateSpy,
        delete: jest.fn<any>().mockResolvedValue({}),
      },
    },
    zones: {
      create: jest.fn<any>().mockResolvedValue({ id: "z1", name_servers: ["ns1", "ns2"] }),
      list: cfZonesListSpy.mockResolvedValue({ result: [] }),
      delete: jest.fn<any>().mockResolvedValue({}),
      settings: { get: jest.fn<any>().mockResolvedValue({ value: "medium" }) },
    },
    rulesets: {
      phases: {
        update: cfRulesetsPhasesSpy.mockResolvedValue({}),
      },
    },
  }));
});

// ── DNS module (for cloudflare.service) ─────────────────────────────────
const mockResolveNs = jest.fn<any>().mockResolvedValue([]);
jest.mock("dns/promises", () => ({
  resolveNs: mockResolveNs,
  resolve: jest.fn<any>().mockResolvedValue([]),
}));

// ── Domain service & repository ─────────────────────────────────────────
jest.mock("@/services/domain.service", () => ({
  updateDomainDnsStatus: jest.fn<any>().mockResolvedValue(undefined),
}));
jest.mock("@/repositories/domain.repository", () => ({
  updateDomain: jest.fn<any>().mockResolvedValue({}),
}));

// ── Provider mock (for health check services) ──────────────────────────
const mockGetWarmupAnalytics = jest.fn<any>();
const mockGetAccount = jest.fn<any>();

jest.mock("@/services/sequencer-providers", () => ({
  getProvider: () => ({
    getWarmupAnalytics: mockGetWarmupAnalytics,
    getAccount: mockGetAccount,
  }),
}));

// ── Repository mocks (for health check services) ───────────────────────
jest.mock("@/repositories/health-check.repository", () => ({
  findActiveMailboxesWithSequencerForUser: jest.fn<any>().mockResolvedValue([]),
  findActiveMailboxWithSequencer: jest.fn<any>().mockResolvedValue(null),
  findDistinctUserIdsWithActiveMailboxes: jest.fn<any>().mockResolvedValue([]),
}));
jest.mock("@/repositories/health-settings.repository", () => ({
  findAllHealthSettings: jest.fn<any>().mockResolvedValue([]),
  findHealthSettingsByUserId: jest.fn<any>().mockResolvedValue(null),
}));
jest.mock("@/repositories/health.repository", () => ({
  updateMailboxHealthFields: jest.fn<any>().mockResolvedValue(undefined),
}));
jest.mock("@/services/health-suspend.service", () => ({
  suspendMailbox: jest.fn<any>().mockResolvedValue(undefined),
}));
jest.mock("@/services/health-computation.service", () => ({
  HEALTH_CONSTANTS: { ANALYTICS_LOOKBACK_DAYS: 7, MIN_SENT_FOR_EVALUATION: 20 },
  resolveThresholds: jest.fn<any>().mockReturnValue({
    autoSuspend: false,
    inboxRateThreshold: 0.8,
    domainDegradationRatio: 0.5,
  }),
  computeMailboxHealth: jest.fn<any>().mockReturnValue({
    mailboxId: "m1",
    emailAddress: "a@b.com",
    domainId: "d1",
    userId: "u1",
    healthScore: 0.9,
    isDegraded: false,
    degradedAt: null,
  }),
  recomputeDomainHealth: jest.fn<any>().mockResolvedValue(undefined),
}));
jest.mock("@/services/health-persistence.service", () => ({
  persistHealthResults: jest.fn<any>().mockResolvedValue(undefined),
  persistDailySummariesFromEntries: jest.fn<any>().mockResolvedValue(undefined),
  applyHealthUpdates: jest.fn<any>().mockResolvedValue({ degradedCount: 0, recoveredCount: 0 }),
}));

// ── HTTP mocks (for instantly provider) ─────────────────────────────────
const mockHttpGet = jest.fn<any>();
const mockHttpPost = jest.fn<any>();
const mockHttpPatch = jest.fn<any>();
const mockHttpDelete = jest.fn<any>();
const mockAxiosPatch = jest.fn<any>();
const mockAxiosGet = jest.fn<any>();

jest.mock("@/lib/http", () => ({
  http: {
    get: mockAxiosGet,
    patch: mockAxiosPatch,
    post: jest.fn<any>().mockResolvedValue({ data: {} }),
  },
  httpGet: mockHttpGet,
  httpPost: mockHttpPost,
  httpPatch: mockHttpPatch,
  httpDelete: mockHttpDelete,
}));

// ── CTD guard mock ──────────────────────────────────────────────────────
jest.mock("@/services/sequencer-providers/ctd-guard", () => ({
  extractEmailDomain: jest.fn<any>((email: string) => email.split("@")[1] ?? ""),
  enforceCtdConfig: jest.fn<any>((config: unknown) => ({ config, created: false })),
}));

// ── Constants mock ──────────────────────────────────────────────────────
jest.mock("@/lib/constants", () => ({
  INSTANTLY_BASE_URL: "https://api.instantly.ai/api/v2",
  instantlyAuthHeaders: (apiKey: string) => ({
    headers: { Authorization: `Bearer ${apiKey}` },
  }),
  ACTIVE_MAILBOX_STATUSES: ["ACTIVE", "WARMING"],
  WEBHOOK_BASE_URL: "https://app.coldbirds.com",
  WEBHOOK_ROUTES: { INSTANTLY: "/api/webhooks/instantly" },
}));

// ── Mail server config mock ─────────────────────────────────────────────
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {},
  getMailPassword: jest.fn<any>().mockReturnValue("pass"),
}));

// ═══════════════════════════════════════════════════════════════════════════
// ENV & SETUP
// ═══════════════════════════════════════════════════════════════════════════

beforeAll(() => {
  process.env.CLOUDFLARE_API_TOKEN = "test-token";
  process.env.CLOUDFLARE_ACCOUNT_ID = "test-account";
});

beforeEach(() => {
  jest.clearAllMocks();
});

// ═══════════════════════════════════════════════════════════════════════════
// 1. cloudflare-dns.service — priority branch in updateCloudflareDnsRecord
//    Lines 143-144: if (data.priority !== undefined && ["MX","SRV","URI"].includes(data.type))
// ═══════════════════════════════════════════════════════════════════════════

describe("cloudflare-dns.service: updateCloudflareDnsRecord priority branch", () => {
  it("sets params.priority when updating an MX record with priority", async () => {
    cfDnsRecordUpdateSpy.mockResolvedValue({
      id: "r1",
      type: "MX",
      name: "example.com",
      content: "mail.example.com",
      ttl: 1,
      proxied: false,
      priority: 10,
    });

    const { updateCloudflareDnsRecord } = require("@/services/cloudflare-dns.service");
    const result = await updateCloudflareDnsRecord("z1", "r1", {
      type: "MX",
      name: "example.com",
      content: "mail.example.com",
      ttl: 1,
      proxied: false,
      priority: 10,
    });

    expect(result.success).toBe(true);
    expect(result.data?.priority).toBe(10);

    // Verify that the Cloudflare SDK was called with priority in params
    expect(cfDnsRecordUpdateSpy).toHaveBeenCalledWith(
      "r1",
      expect.objectContaining({ priority: 10 }),
    );
  });

  it("sets params.priority when updating an SRV record with priority", async () => {
    cfDnsRecordUpdateSpy.mockResolvedValue({
      id: "r2",
      type: "SRV",
      name: "_sip._tcp.example.com",
      content: "sipserver.example.com",
      ttl: 1,
      proxied: false,
      priority: 5,
    });

    const { updateCloudflareDnsRecord } = require("@/services/cloudflare-dns.service");
    const result = await updateCloudflareDnsRecord("z1", "r2", {
      type: "SRV",
      name: "_sip._tcp.example.com",
      content: "sipserver.example.com",
      ttl: 1,
      proxied: false,
      priority: 5,
    });

    expect(result.success).toBe(true);
    expect(cfDnsRecordUpdateSpy).toHaveBeenCalledWith(
      "r2",
      expect.objectContaining({ priority: 5 }),
    );
  });

  it("does NOT set priority for a TXT record even if priority is provided", async () => {
    cfDnsRecordUpdateSpy.mockResolvedValue({
      id: "r3",
      type: "TXT",
      name: "example.com",
      content: "v=spf1 ~all",
      ttl: 1,
      proxied: false,
    });

    const { updateCloudflareDnsRecord } = require("@/services/cloudflare-dns.service");
    await updateCloudflareDnsRecord("z1", "r3", {
      type: "TXT",
      name: "example.com",
      content: "v=spf1 ~all",
      ttl: 1,
      proxied: false,
      priority: 10,
    });

    // Priority should NOT be in the params for TXT
    const callParams = cfDnsRecordUpdateSpy.mock.calls[0]![1] as Record<string, unknown>;
    expect(callParams.priority).toBeUndefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 2. health-check-streaming.service — existing.mailboxes.push(mb)
//    Line 74: two mailboxes sharing the same sequencer key
// ═══════════════════════════════════════════════════════════════════════════

describe("health-check-streaming.service: sequencer grouping with 2 mailboxes", () => {
  it("groups 2 mailboxes under the same sequencer (L74 push branch)", async () => {
    const {
      findActiveMailboxesWithSequencerForUser,
    } = require("@/repositories/health-check.repository");
    const {
      findHealthSettingsByUserId,
    } = require("@/repositories/health-settings.repository");

    const sharedSequencer = { id: "s1", type: "INSTANTLY", apiKey: "key1" };

    const mailboxes = [
      {
        id: "m1",
        emailAddress: "alpha@domain.com",
        domainId: "d1",
        isDegraded: false,
        degradedAt: null,
        sequencerMailboxes: [{ sequencer: sharedSequencer }],
      },
      {
        id: "m2",
        emailAddress: "beta@domain.com",
        domainId: "d1",
        isDegraded: false,
        degradedAt: null,
        sequencerMailboxes: [{ sequencer: sharedSequencer }],
      },
    ];

    findActiveMailboxesWithSequencerForUser.mockResolvedValue(mailboxes);
    findHealthSettingsByUserId.mockResolvedValue(null);

    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [
        { email: "alpha@domain.com", date: "2026-02-20", sent: 30, landed_inbox: 25, landed_spam: 2, replied: 3, health_score: 90 },
        { email: "beta@domain.com", date: "2026-02-20", sent: 28, landed_inbox: 24, landed_spam: 1, replied: 2, health_score: 92 },
      ],
    });
    mockGetAccount.mockResolvedValue({ success: true, data: { email: "alpha@domain.com", status: 1, warmup_status: 1, warmup_score: 90, daily_limit: 50 } });

    const { runUserHealthCheckWithProgress } = require("@/services/health-check-streaming.service");
    const onProgress = jest.fn<any>();

    await runUserHealthCheckWithProgress("u1", onProgress);

    // Should reach "done" successfully — both mailboxes processed via one sequencer group
    const doneCalls = onProgress.mock.calls.filter((c: any) => c[0].phase === "done");
    expect(doneCalls.length).toBe(1);

    // The analytics fetch should only happen once (single group)
    expect(mockGetWarmupAnalytics).toHaveBeenCalledTimes(1);
    // Both emails sent in one call
    expect(mockGetWarmupAnalytics).toHaveBeenCalledWith(
      "key1",
      expect.arrayContaining(["alpha@domain.com", "beta@domain.com"]),
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 3. health-check.service — fetchAnalyticsBySequencer grouping
//    Line 215: existing.mailboxes.push(mb) for same sequencer group
// ═══════════════════════════════════════════════════════════════════════════

describe("health-check.service: fetchAnalyticsBySequencer groups 2 mailboxes", () => {
  it("groups 2 mailboxes under the same sequencer key (L215 push branch)", async () => {
    const {
      findActiveMailboxesWithSequencerForUser,
      findDistinctUserIdsWithActiveMailboxes,
    } = require("@/repositories/health-check.repository");

    const sharedSequencer = { id: "s1", type: "INSTANTLY", apiKey: "key1" };

    const mailboxes = [
      {
        id: "m1",
        emailAddress: "one@test.com",
        domainId: "d1",
        isDegraded: false,
        degradedAt: null,
        sequencerMailboxes: [{ sequencer: sharedSequencer }],
      },
      {
        id: "m2",
        emailAddress: "two@test.com",
        domainId: "d1",
        isDegraded: false,
        degradedAt: null,
        sequencerMailboxes: [{ sequencer: sharedSequencer }],
      },
    ];

    findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["u1"]);
    findActiveMailboxesWithSequencerForUser.mockResolvedValue(mailboxes);

    mockGetWarmupAnalytics.mockResolvedValue({
      success: true,
      data: [
        { email: "one@test.com", date: "2026-02-20", sent: 40, landed_inbox: 35, landed_spam: 2, replied: 3, health_score: 88 },
        { email: "two@test.com", date: "2026-02-20", sent: 38, landed_inbox: 33, landed_spam: 1, replied: 2, health_score: 91 },
      ],
    });
    mockGetAccount.mockResolvedValue({ success: true, data: { email: "one@test.com", status: 1, warmup_status: 1, warmup_score: 88, daily_limit: 50 } });

    const { runHealthCheck } = require("@/services/health-check.service");
    const result = await runHealthCheck();

    expect(result.success).toBe(true);
    // Analytics should be fetched once per sequencer group (both mailboxes share the same)
    expect(mockGetWarmupAnalytics).toHaveBeenCalledTimes(1);
    expect(mockGetWarmupAnalytics).toHaveBeenCalledWith(
      "key1",
      expect.arrayContaining(["one@test.com", "two@test.com"]),
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 4. cloudflare.service — redirect when primaryDomain !== domain.name
//    Line 370: setupDomainRedirect call
// ═══════════════════════════════════════════════════════════════════════════

describe("cloudflare.service: verifyDomainDns redirect branch", () => {
  it("calls setupDomainRedirect when domain is not the primary domain (L370)", async () => {
    // Domain whose customer has a DIFFERENT primary domain
    mockPrisma.domain.findUnique.mockResolvedValue({
      id: "d1",
      name: "secondary.com",
      cloudflareZoneId: "z1",
      assignedNameservers: [],
      customer: { id: "c1", primaryDomain: "primary.com" },
    });

    // DNS records list returns SPF + DMARC already present
    cfDnsRecordListSpy.mockResolvedValue({
      result: [
        { type: "TXT", name: "secondary.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.secondary.com", content: "v=DMARC1; p=reject" },
      ],
    });

    // Redirect setup succeeds
    cfDnsRecordCreateSpy.mockResolvedValue({
      id: "r1", type: "A", name: "secondary.com", content: "192.0.2.1", ttl: 1, proxied: true,
    });
    cfRulesetsPhasesSpy.mockResolvedValue({});

    const { verifyDomainDns } = require("@/services/cloudflare.service");
    const result = await verifyDomainDns("d1");

    expect(result.success).toBe(true);

    // Verify that the redirect ruleset was set up (part of setupDomainRedirect)
    expect(cfRulesetsPhasesSpy).toHaveBeenCalledWith(
      "http_request_dynamic_redirect",
      expect.objectContaining({
        zone_id: "z1",
        rules: expect.arrayContaining([
          expect.objectContaining({
            action: "redirect",
            expression: expect.stringContaining("secondary.com"),
            action_parameters: expect.objectContaining({
              from_value: expect.objectContaining({
                target_url: { value: "https://primary.com" },
              }),
            }),
          }),
        ]),
      }),
    );
  });

  it("does NOT call redirect when domain IS the primary domain", async () => {
    mockPrisma.domain.findUnique.mockResolvedValue({
      id: "d2",
      name: "primary.com",
      cloudflareZoneId: "z2",
      assignedNameservers: [],
      customer: { id: "c1", primaryDomain: "primary.com" },
    });

    cfDnsRecordListSpy.mockResolvedValue({
      result: [
        { type: "TXT", name: "primary.com", content: "v=spf1 include:_spf.google.com ~all" },
        { type: "TXT", name: "_dmarc.primary.com", content: "v=DMARC1; p=reject" },
      ],
    });

    const { verifyDomainDns } = require("@/services/cloudflare.service");
    await verifyDomainDns("d2");

    // No redirect should be set up
    expect(cfRulesetsPhasesSpy).not.toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// 5. instantly.provider — buildWarmupPayload with warmCustomTrackingDomain=false
//    Lines 315-317: returns { ...payload, remove_tracking_domain: true }
// ═══════════════════════════════════════════════════════════════════════════

describe("instantly.provider: updateWarmupSettings with warmCustomTrackingDomain=false", () => {
  it("sends remove_tracking_domain: true when warmCustomTrackingDomain is false (L315-317)", async () => {
    // Mock httpGet for the account status check inside startWarmup
    mockHttpGet.mockResolvedValue({ email: "test@domain.com", warmup_status: 0 });

    // Mock http.patch for patchWithCtdRetry
    mockAxiosPatch.mockResolvedValue({ data: {} });

    // Mock httpPost for enable warmup call
    mockHttpPost.mockResolvedValue({ status: "ok" });

    const { instantlyProvider } = require("@/services/sequencer-providers/instantly.provider");

    const config = {
      dailyWarmupLimit: 25,
      incrementPerDay: 2,
      disableSlowRamp: false,
      weekdaysOnly: false,
      readEmulation: true,
      warmCustomTrackingDomain: false,
      openRate: 50,
      replyRate: 30,
      spamProtection: 20,
      markImportant: 50,
    };

    await instantlyProvider.startWarmup("test-api-key", "test@domain.com", config);

    // Verify http.patch was called with payload containing remove_tracking_domain: true
    expect(mockAxiosPatch).toHaveBeenCalledTimes(1);
    const patchPayload = mockAxiosPatch.mock.calls[0]![1] as Record<string, unknown>;
    expect(patchPayload.remove_tracking_domain).toBe(true);
  });

  it("sends remove_tracking_domain: true via updateWarmupSettings", async () => {
    mockAxiosPatch.mockResolvedValue({ data: {} });

    const { instantlyProvider } = require("@/services/sequencer-providers/instantly.provider");

    const config = {
      dailyWarmupLimit: 30,
      incrementPerDay: 3,
      disableSlowRamp: true,
      weekdaysOnly: true,
      readEmulation: false,
      warmCustomTrackingDomain: false,
      openRate: 60,
      replyRate: 35,
      spamProtection: 25,
      markImportant: 40,
    };

    const result = await instantlyProvider.updateWarmupSettings("test-api-key", "user@example.com", config);

    expect(result.success).toBe(true);
    expect(mockAxiosPatch).toHaveBeenCalledTimes(1);

    const patchPayload = mockAxiosPatch.mock.calls[0]![1] as Record<string, unknown>;
    expect(patchPayload.remove_tracking_domain).toBe(true);
    // Also verify the warmup config is in the payload
    expect(patchPayload.warmup).toBeDefined();
  });
});
