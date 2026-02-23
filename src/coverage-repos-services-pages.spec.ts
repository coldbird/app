/**
 * Coverage gap tests — Repositories, Services, Pages, Lib, Cron
 *
 * Targets specific uncovered lines identified by coverage analysis.
 * Each describe block documents the exact source file and line range.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ═════════════════════════════════════════════════════════════════════════════
// MOCKS — Module-level mocks (hoisted by Jest)
// ═════════════════════════════════════════════════════════════════════════════

// ── Custom Prisma mock (overrides global jest.setup.ts) ──────────────────
const mockPrisma = {
  user: { update: jest.fn<any>(), findUnique: jest.fn<any>() },
  mailbox: { findMany: jest.fn<any>(), count: jest.fn<any>() },
  domain: { findUnique: jest.fn<any>() },
  $queryRawUnsafe: jest.fn<any>(),
  $queryRaw: jest.fn<any>(),
  $executeRaw: jest.fn<any>(),
};
jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

// ── Repository mocks (for service / page tests) ─────────────────────────
jest.mock("@/repositories/admin.repository");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/user.repository");
jest.mock("@/repositories/booking.repository");
jest.mock("@/repositories/health-check.repository");
jest.mock("@/repositories/health.repository");
jest.mock("@/repositories/health-settings.repository");
jest.mock("@/repositories/health-analytics.repository");
jest.mock("@/repositories/health-views.repository");
jest.mock("@/repositories/customer.repository");
jest.mock("@/repositories/domain.repository");
jest.mock("@/repositories/virtual-profile.repository");
jest.mock("@/repositories/sequencer.repository");
jest.mock("@/repositories/tag.repository");
jest.mock("@/repositories/warmup-strategy.repository");
jest.mock("@/repositories/onboarding.repository");
jest.mock("@/repositories/domain-provider.repository");

// ── Service mocks ────────────────────────────────────────────────────────
jest.mock("@/services/sequencer.service");
jest.mock("@/services/mail-verify.service");
jest.mock("@/services/warmup-overrides.service");
jest.mock("@/services/warmup-strategy.service");
jest.mock("@/services/health-computation.service");
jest.mock("@/services/health-persistence.service");
jest.mock("@/services/health-suspend.service");
jest.mock("@/services/sequencer-providers");
jest.mock("@/services/health-dashboard.service");
jest.mock("@/services/booking-helpers");
jest.mock("@/services/domain.service");

// ── Lib mocks ────────────────────────────────────────────────────────────
jest.mock("@/lib/ics");
jest.mock("@/lib/smtp-send");
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>((_p: string, pass: string, appPass: string | null) => appPass ?? pass),
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
  serializeForClient: <T,>(data: T): T => data,
}));

// ── Next.js / Sentry mocks (for cron route) ─────────────────────────────
jest.mock("next/server", () => ({
  NextResponse: {
    json: (body: unknown, init?: { status?: number }) => ({
      json: async () => body,
      status: init?.status ?? 200,
    }),
  },
}));
jest.mock("@sentry/nextjs", () => ({
  captureCheckIn: jest.fn<any>().mockReturnValue("check-in-id"),
  captureException: jest.fn<any>(),
}));

// ── HTTP mocks (for instantly provider) ──────────────────────────────────
const mockHttpGet = jest.fn<any>();
const mockHttpPost = jest.fn<any>();
const mockHttpPatch = jest.fn<any>();
const mockHttpDelete = jest.fn<any>();
jest.mock("@/lib/http", () => ({
  http: { get: jest.fn<any>(), post: jest.fn<any>(), patch: jest.fn<any>() },
  httpGet: mockHttpGet,
  httpPost: mockHttpPost,
  httpPatch: mockHttpPatch,
  httpDelete: mockHttpDelete,
}));

// ── CTD guard mock (for instantly provider) ──────────────────────────────
jest.mock("@/services/sequencer-providers/ctd-guard", () => ({
  extractEmailDomain: jest.fn<any>((email: string) => email.split("@")[1] ?? ""),
  enforceCtdConfig: jest.fn<any>((config: unknown) => ({ config, created: false })),
}));

// ── Sentry mock (for cron route) ─────────────────────────────────────────
jest.mock("@sentry/nextjs", () => ({
  captureCheckIn: jest.fn<any>().mockReturnValue("check-in-id"),
  captureException: jest.fn<any>(),
}));

// ── Client component stubs (for page tests — no JSX needed) ─────────────
jest.mock("@/components/mailboxes/mailbox-list-client", () => ({
  MailboxListClient: () => null,
}));
jest.mock("@/components/domains/domain-list-client", () => ({
  DomainListClient: () => null,
}));
jest.mock("@/components/profiles/profile-list-client", () => ({
  ProfileListClient: () => null,
}));
jest.mock("@/components/sequencers/sequencer-list-client", () => ({
  SequencerListClient: () => null,
}));
jest.mock("@/components/sequencers/warmup-strategy-list-client", () => ({
  WarmupStrategyListClient: () => null,
}));

// ═════════════════════════════════════════════════════════════════════════════
// Imports — mocked repo/service handles (casted for TypeScript)
// ═════════════════════════════════════════════════════════════════════════════

import { auth } from "@/lib/auth";

// Actual repo implementations (bypass jest.mock; still use mockPrisma)
const actualHealthViewsRepo = jest.requireActual("@/repositories/health-views.repository") as {
  findMailboxesHealthPaginated: (f: Record<string, unknown>) => Promise<unknown>;
};
const actualUserRepo = jest.requireActual("@/repositories/user.repository") as {
  updateUserProfile: (id: string, data: Record<string, unknown>) => Promise<unknown>;
};
const actualMailboxRepo = jest.requireActual("@/repositories/mailbox.repository") as {
  findMailboxesPaginated: (f: Record<string, unknown>) => Promise<unknown>;
};
const actualHealthAnalyticsRepo = jest.requireActual("@/repositories/health-analytics.repository") as {
  getAggregatedMetrics: (p: Record<string, unknown>) => Promise<unknown>;
};

// Mocked repo handles
const adminRepo = require("@/repositories/admin.repository") as {
  findAdminMailboxById: jest.Mock<any>;
  findUserIdByCustomerId: jest.Mock<any>;
  findMailboxesWithActiveNs: jest.Mock<any>;
  updateMailboxAdminFields: jest.Mock<any>;
  confirmMailboxAdmin: jest.Mock<any>;
  saveMailboxTotpSecret: jest.Mock<any>;
  saveMailboxAppPassword: jest.Mock<any>;
  updateMailboxPasswordAdmin: jest.Mock<any>;
};

const bookingRepo = require("@/repositories/booking.repository") as {
  findBookingById: jest.Mock<any>;
  cancelBooking: jest.Mock<any>;
  findBookingsByUser: jest.Mock<any>;
};
const mailboxRepoMock = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
  findMailboxesPaginated: jest.Mock<any>;
  countMailboxesByStatusGroup: jest.Mock<any>;
};
const userRepoMock = require("@/repositories/user.repository") as {
  findUserById: jest.Mock<any>;
};
const customerRepoMock = require("@/repositories/customer.repository") as {
  findAllCustomers: jest.Mock<any>;
};
const domainRepoMock = require("@/repositories/domain.repository") as {
  findDomainsPaginated: jest.Mock<any>;
  countDomainsByNsStatusGroup: jest.Mock<any>;
  countDomainsByDnsStatusGroup: jest.Mock<any>;
  findAllDomains: jest.Mock<any>;
};
const profileRepoMock = require("@/repositories/virtual-profile.repository") as {
  findAllVirtualProfiles: jest.Mock<any>;
  findProfilesPaginated: jest.Mock<any>;
  countProfilesByGenderGroup: jest.Mock<any>;
};
const sequencerRepoMock = require("@/repositories/sequencer.repository") as {
  findAllSequencers: jest.Mock<any>;
};
const tagRepoMock = require("@/repositories/tag.repository") as {
  findAllTags: jest.Mock<any>;
};
const warmupStrategyRepoMock = require("@/repositories/warmup-strategy.repository") as {
  findAllWarmupStrategies: jest.Mock<any>;
};
const healthRepoMock = require("@/repositories/health.repository") as {
  deleteSnapshotsOlderThan: jest.Mock<any>;
  updateMailboxHealthFields: jest.Mock<any>;
};
const healthCheckRepoMock = require("@/repositories/health-check.repository") as {
  findDistinctUserIdsWithActiveMailboxes: jest.Mock<any>;
  findActiveMailboxesWithSequencerForUser: jest.Mock<any>;
  findActiveMailboxWithSequencer: jest.Mock<any>;
};
const healthSettingsRepoMock = require("@/repositories/health-settings.repository") as {
  findAllHealthSettings: jest.Mock<any>;
  findHealthSettingsByUserId: jest.Mock<any>;
};

// Mocked service handles
const sequencerService = require("@/services/sequencer.service") as {
  enableMailboxWarmup: jest.Mock<any>;
  disableMailboxWarmup: jest.Mock<any>;
  getMailboxWarmupAnalytics: jest.Mock<any>;
  getMailboxProviderAccount: jest.Mock<any>;
  connectMailboxToSequencer: jest.Mock<any>;
  disconnectMailboxFromSequencer: jest.Mock<any>;
  retryMailboxOnProvider: jest.Mock<any>;
};
const healthDashboardService = require("@/services/health-dashboard.service") as {
  populateDailySummaries: jest.Mock<any>;
};
const bookingHelpers = require("@/services/booking-helpers") as {
  toBookingRow: jest.Mock<any>;
  buildInviteHtml: jest.Mock<any>;
  extractSmtpCredentials: jest.Mock<any>;
};
const icsLib = require("@/lib/ics") as {
  generateICS: jest.Mock<any>;
};
const smtpLib = require("@/lib/smtp-send") as {
  sendViaMailbox: jest.Mock<any>;
};
const healthComputation = require("@/services/health-computation.service") as {
  resolveThresholds: jest.Mock<any>;
  computeMailboxHealth: jest.Mock<any>;
  recomputeDomainHealth: jest.Mock<any>;
  HEALTH_CONSTANTS: Record<string, number>;
};
const healthPersistence = require("@/services/health-persistence.service") as {
  persistHealthResults: jest.Mock<any>;
  persistDailySummariesFromEntries: jest.Mock<any>;
  applyHealthUpdates: jest.Mock<any>;
};
const providers = require("@/services/sequencer-providers") as {
  getProvider: jest.Mock<any>;
};

// ═════════════════════════════════════════════════════════════════════════════
// GLOBAL SETUP
// ═════════════════════════════════════════════════════════════════════════════

const mockSession = { user: { id: "u1", name: "Test User", email: "test@example.com", image: null } };

beforeEach(() => {
  jest.clearAllMocks();
  (auth as jest.Mock<any>).mockResolvedValue(mockSession);
});

// ═════════════════════════════════════════════════════════════════════════════
// 1. REPOSITORY TESTS
// ═════════════════════════════════════════════════════════════════════════════

describe("Repositories — uncovered lines", () => {
  // ── health-views.repository (lines 147-172) ─────────────────────────────

  describe("health-views.repository — buildHealthWhere filters", () => {
    beforeEach(() => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);
    });

    it("applies provider filter (line ~150)", async () => {
      await actualHealthViewsRepo.findMailboxesHealthPaginated({
        userId: "u1",
        page: 1,
        provider: "INSTANTLY",
      });
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sequencerMailboxes: expect.objectContaining({
              some: expect.objectContaining({
                sequencer: expect.objectContaining({ type: "INSTANTLY" }),
              }),
            }),
          }),
        }),
      );
    });

    it("applies status=degraded filter (line ~155)", async () => {
      await actualHealthViewsRepo.findMailboxesHealthPaginated({
        userId: "u1",
        page: 1,
        status: "degraded",
      });
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isDegraded: true }),
        }),
      );
    });

    it("applies status=healthy filter (line ~157)", async () => {
      await actualHealthViewsRepo.findMailboxesHealthPaginated({
        userId: "u1",
        page: 1,
        status: "healthy",
      });
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isDegraded: false }),
        }),
      );
    });

    it("applies warmupDaysMin and warmupDaysMax filters (lines ~163-172)", async () => {
      await actualHealthViewsRepo.findMailboxesHealthPaginated({
        userId: "u1",
        page: 1,
        warmupDaysMin: 5,
        warmupDaysMax: 30,
      });
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            sequencerMailboxes: expect.objectContaining({
              some: expect.objectContaining({
                warmupStartedAt: expect.any(Object),
              }),
            }),
          }),
        }),
      );
    });
  });

  // ── user.repository (lines 34-38) ──────────────────────────────────────

  describe("user.repository — updateUserProfile", () => {
    it("calls prisma.user.update with id and data (lines 34-38)", async () => {
      mockPrisma.user.update.mockResolvedValue({ id: "u1", name: "Alice", email: "a@b.com" });
      await actualUserRepo.updateUserProfile("u1", { name: "Alice" });
      expect(mockPrisma.user.update).toHaveBeenCalledWith({
        where: { id: "u1" },
        data: { name: "Alice" },
      });
    });
  });

  // ── mailbox.repository (lines 47-48) ───────────────────────────────────

  describe("mailbox.repository — customerId filter", () => {
    beforeEach(() => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);
    });

    it("merges customerId into domain where clause (lines 47-48)", async () => {
      await actualMailboxRepo.findMailboxesPaginated({
        userId: "u1",
        page: 1,
        customerId: "cust-1",
      });
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            domain: expect.objectContaining({ customerId: "cust-1" }),
          }),
        }),
      );
    });
  });

  // ── health-analytics.repository (lines 93-100) ─────────────────────────

  describe("health-analytics.repository — optional filters", () => {
    it("includes domainId and mailboxId in query params (lines 93-100)", async () => {
      mockPrisma.$queryRawUnsafe.mockResolvedValue([
        {
          bucket: new Date("2026-02-01"),
          avg_inbox_rate: 0.9,
          avg_spam_rate: 0.05,
          avg_health_score: 0.85,
          total_sent: BigInt(100),
          total_inbox: BigInt(90),
          total_spam: BigInt(5),
          total_replied: BigInt(10),
          mailbox_count: BigInt(3),
          avg_warmup_score: 80,
          avg_daily_limit: 50,
        },
      ]);

      await actualHealthAnalyticsRepo.getAggregatedMetrics({
        userId: "u1",
        from: new Date("2026-01-01"),
        to: new Date("2026-02-01"),
        granularity: "day",
        domainId: "dom-1",
        mailboxId: "mb-1",
      });

      // The function builds a raw SQL query with positional params.
      // We verify $queryRawUnsafe was called with userId, from, to, domainId, mailboxId.
      expect(mockPrisma.$queryRawUnsafe).toHaveBeenCalledWith(
        expect.stringContaining("date_trunc"),
        "u1",
        expect.any(Date),
        expect.any(Date),
        "dom-1",
        "mb-1",
      );
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 2. SERVICE TESTS
// ═════════════════════════════════════════════════════════════════════════════

describe("Services — uncovered lines", () => {
  // ── admin.service (lines 269-270, 282-283: success paths) ──────────────

  describe("admin.service — warmup enable/disable success paths", () => {
    let adminService: typeof import("@/services/admin.service");

    beforeEach(async () => {
      adminService = await import("@/services/admin.service");
    });

    it("adminEnableMailboxWarmup succeeds when user resolves (lines 269-270)", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        domain: { customerId: "cust-1" },
      });
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user-1");
      sequencerService.enableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await adminService.adminEnableMailboxWarmup("mbx-1");
      expect(result.success).toBe(true);
      expect(sequencerService.enableMailboxWarmup).toHaveBeenCalledWith("mbx-1", "user-1");
    });

    it("adminDisableMailboxWarmup succeeds when user resolves (lines 282-283)", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mbx-1",
        domain: { customerId: "cust-1" },
      });
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user-1");
      sequencerService.disableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await adminService.adminDisableMailboxWarmup("mbx-1");
      expect(result.success).toBe(true);
      expect(sequencerService.disableMailboxWarmup).toHaveBeenCalledWith("mbx-1", "user-1");
    });
  });

  // ── booking.service (lines 201-202: includeUserAsGuest in cancel) ──────

  describe("booking.service — cancel with includeUserAsGuest", () => {
    let bookingService: typeof import("@/services/booking.service");

    beforeEach(async () => {
      bookingService = await import("@/services/booking.service");
      icsLib.generateICS.mockReturnValue("BEGIN:VCALENDAR\nEND:VCALENDAR");
      smtpLib.sendViaMailbox.mockResolvedValue({ success: true });
      bookingHelpers.toBookingRow.mockImplementation((b: unknown) => b);
      bookingHelpers.buildInviteHtml.mockReturnValue("<p>cancelled</p>");
      bookingHelpers.extractSmtpCredentials.mockReturnValue({
        host: "smtp.test.com",
        port: 587,
        user: "u",
        pass: "p",
      });
    });

    it("adds user email to attendees if includeUserAsGuest (lines 201-202)", async () => {
      bookingRepo.findBookingById.mockResolvedValue({
        id: "b1",
        mailboxId: "mb1",
        status: "SCHEDULED",
        icsUid: "uid@test.com",
        subject: "Meeting",
        startTime: new Date("2026-03-01T10:00:00Z"),
        duration: 30,
        timezone: "UTC",
        meetLink: "https://meet.test",
      });
      bookingRepo.cancelBooking.mockResolvedValue({
        attendees: [{ email: "other@test.com" }],
        includeUserAsGuest: true,
        sequence: 2,
      });
      mailboxRepoMock.findMailboxById.mockResolvedValue({
        emailAddress: "admin@test.com",
      });
      userRepoMock.findUserById.mockResolvedValue({
        id: "u1",
        email: "user@test.com",
      });

      const result = await bookingService.cancelExistingBooking("u1", "b1");
      expect(result.success).toBe(true);
      // The ICS should be generated with user@test.com added to attendees
      expect(icsLib.generateICS).toHaveBeenCalledWith(
        expect.objectContaining({
          attendeeEmails: ["other@test.com", "user@test.com"],
        }),
      );
    });
  });

  // ── health-check.service (lines 80-81: insufficient sent warning) ──────

  describe("health-check.service — analytics warning & single check paths", () => {
    let healthCheckService: typeof import("@/services/health-check.service");

    beforeEach(async () => {
      healthCheckService = await import("@/services/health-check.service");
      healthComputation.HEALTH_CONSTANTS = {
        INBOX_RATE_THRESHOLD: 0.9,
        DOMAIN_DEGRADED_RATIO: 0.75,
        CHECK_INTERVAL_HOURS: 6,
        ANALYTICS_LOOKBACK_DAYS: 7,
        MIN_SENT_FOR_EVALUATION: 10,
      };
      healthComputation.resolveThresholds.mockReturnValue({
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
        autoSuspend: false,
      });
    });

    it("warns when entries exist but recentSent < minimum (lines 80-81)", async () => {
      healthCheckRepoMock.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["u1"]);
      healthSettingsRepoMock.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepoMock.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb1",
          emailAddress: "test@example.com",
          domainId: "dom1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "k1" } }],
        },
      ]);

      // Return entries with recent date but low sent count → triggers line 80-81
      const recentDate = new Date();
      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "test@example.com", date: recentDate.toISOString(), sent: 3, inbox: 2, spam: 0, replied: 0 }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: { warmupScore: 80, dailyLimit: 20, accountStatus: "active" } }),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb1",
        email: "test@example.com",
        domainId: "dom1",
        userId: "u1",
        healthScore: 0.9,
        inboxRate: 0.67,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await healthCheckService.runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data?.warnings?.length).toBeGreaterThan(0);
      expect(result.data?.warnings?.[0]).toContain("Only 3 emails sent");
    });

    it("returns error when single mailbox computed is null (line 215)", async () => {
      healthCheckRepoMock.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb1",
        emailAddress: "test@example.com",
        domainId: "dom1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "u1" } },
        sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "k1" } }],
      });
      healthSettingsRepoMock.findHealthSettingsByUserId.mockResolvedValue(null);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      providers.getProvider.mockReturnValue(mockProvider);
      healthComputation.computeMailboxHealth.mockReturnValue(null);

      const result = await healthCheckService.runSingleMailboxCheck("mb1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Insufficient data");
    });

    it("collects account info in fetchAnalyticsBySequencer (lines 250-254)", async () => {
      healthCheckRepoMock.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["u1"]);
      healthSettingsRepoMock.findAllHealthSettings.mockResolvedValue([]);
      healthCheckRepoMock.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb1",
          emailAddress: "test@example.com",
          domainId: "dom1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "k1" } }],
        },
      ]);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
        getAccount: jest.fn<any>().mockResolvedValue({
          success: true,
          data: { warmupScore: 80, dailyLimit: 20, accountStatus: "active" },
        }),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb1",
        email: "test@example.com",
        domainId: "dom1",
        userId: "u1",
        healthScore: 1.0,
        inboxRate: 0.95,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const result = await healthCheckService.runHealthCheck();
      expect(result.success).toBe(true);
      // getAccount was called to fetch provider account info (lines 250-254)
      expect(mockProvider.getAccount).toHaveBeenCalledWith("k1", "test@example.com");
    });
  });

  // ── health-check-streaming.service (line 74: sequencer grouping) ───────

  describe("health-check-streaming.service — sequencer grouping", () => {
    let streamingService: typeof import("@/services/health-check-streaming.service");

    beforeEach(async () => {
      streamingService = await import("@/services/health-check-streaming.service");
      healthComputation.HEALTH_CONSTANTS = {
        INBOX_RATE_THRESHOLD: 0.9,
        DOMAIN_DEGRADED_RATIO: 0.75,
        CHECK_INTERVAL_HOURS: 6,
        ANALYTICS_LOOKBACK_DAYS: 7,
        MIN_SENT_FOR_EVALUATION: 10,
      };
      healthComputation.resolveThresholds.mockReturnValue({
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
        autoSuspend: false,
      });
    });

    it("groups mailboxes by sequencer key (line 74)", async () => {
      healthCheckRepoMock.findActiveMailboxesWithSequencerForUser.mockResolvedValue([
        {
          id: "mb1",
          emailAddress: "a@test.com",
          domainId: "dom1",
          isDegraded: false,
          degradedAt: null,
          sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "k1" } }],
        },
      ]);
      healthSettingsRepoMock.findHealthSettingsByUserId.mockResolvedValue(null);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      providers.getProvider.mockReturnValue(mockProvider);

      healthComputation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb1",
        email: "a@test.com",
        domainId: "dom1",
        userId: "u1",
        healthScore: 1.0,
        inboxRate: 0.95,
        isDegraded: false,
        degradedAt: null,
      });
      healthPersistence.persistHealthResults.mockResolvedValue(undefined);
      healthPersistence.persistDailySummariesFromEntries.mockResolvedValue(undefined);
      healthPersistence.applyHealthUpdates.mockResolvedValue({ degradedCount: 0, recoveredCount: 0 });
      healthComputation.recomputeDomainHealth.mockResolvedValue(undefined);

      const progress: unknown[] = [];
      await streamingService.runUserHealthCheckWithProgress("u1", (p) => progress.push(p));

      expect(progress.length).toBeGreaterThan(0);
      expect(mockProvider.getWarmupAnalytics).toHaveBeenCalledWith("k1", ["a@test.com"]);
    });
  });

  // ── instantly.provider (lines 315-317: !warmCustomTrackingDomain) ──────

  describe("instantly.provider — warmCustomTrackingDomain=false", () => {
    let instantlyProvider: (typeof import("@/services/sequencer-providers/instantly.provider"))["instantlyProvider"];

    beforeEach(async () => {
      const mod = await import("@/services/sequencer-providers/instantly.provider");
      instantlyProvider = mod.instantlyProvider;
    });

    it("sets remove_tracking_domain=true when warmCustomTrackingDomain is false (lines 315-317)", async () => {
      // patchWithCtdRetry uses http.patch (not httpPatch), so we need the raw http mock
      const httpMod = require("@/lib/http") as {
        http: { patch: jest.Mock<any> };
        httpGet: jest.Mock<any>;
        httpPost: jest.Mock<any>;
      };

      // Mock account status (warmup not active so it enables it)
      httpMod.httpGet.mockResolvedValue({ warmup_status: 0 });
      // Mock the raw http.patch for patchWithCtdRetry
      httpMod.http.patch.mockResolvedValue({ data: { status: "success" } });
      // Mock the POST for warmup enable
      httpMod.httpPost.mockResolvedValue({ status: "success" });

      const warmupConfig = {
        dailyWarmupLimit: 20,
        replyRate: 87,
        incrementPerDay: 2,
        openRate: 87,
        spamProtection: 100,
        markImportant: 36,
        warmCustomTrackingDomain: false,
        weekdaysOnly: false,
        readEmulation: true,
        disableSlowRamp: false,
        warmupTags: [] as string[],
      };

      await instantlyProvider.startWarmup(
        "test-api-key",
        "test@example.com",
        warmupConfig,
      );

      // patchWithCtdRetry calls http.patch with the payload
      expect(httpMod.http.patch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({
          remove_tracking_domain: true,
        }),
        expect.any(Object),
      );
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 3. PAGE TESTS — Exercise .map() callbacks with non-empty data
// ═════════════════════════════════════════════════════════════════════════════

describe("Pages — uncovered mapping/serialization lines", () => {
  // ── sequencers/page.tsx (lines 25-26, 31-33) ──────────────────────────

  describe("SequencersPage — customer & domain mapping", () => {
    it("maps customers and domains (lines 25-26, 31-33)", async () => {
      sequencerRepoMock.findAllSequencers.mockResolvedValue([{ id: "s1", name: "Seq1" }]);
      customerRepoMock.findAllCustomers.mockResolvedValue([
        { id: "c1", name: "Customer One" },
      ]);
      domainRepoMock.findAllDomains.mockResolvedValue([
        { id: "d1", name: "example.com", customerId: "c1" },
      ]);

      const Page = (await import("@/app/(dashboard)/dashboard/sequencers/page")).default;
      const jsx = await Page();

      // The fact that Page() didn't throw means the .map() callbacks executed.
      expect(jsx).toBeDefined();
      expect(customerRepoMock.findAllCustomers).toHaveBeenCalledWith("u1");
      expect(domainRepoMock.findAllDomains).toHaveBeenCalledWith("u1");
    });
  });

  // ── mailboxes/page.tsx (lines 82-83, 88-90, 95-97) ────────────────────

  describe("MailboxesPage — customer, domain, profile mapping", () => {
    it("maps customers, domains, and profiles (lines 82-97)", async () => {
      mailboxRepoMock.findMailboxesPaginated.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 25,
      });
      mailboxRepoMock.countMailboxesByStatusGroup.mockResolvedValue({});
      domainRepoMock.findAllDomains.mockResolvedValue([
        { id: "d1", name: "example.com", customerId: "c1" },
      ]);
      profileRepoMock.findAllVirtualProfiles.mockResolvedValue([
        { id: "p1", firstName: "Alice", lastName: "Smith", customerId: "c1" },
      ]);
      customerRepoMock.findAllCustomers.mockResolvedValue([
        { id: "c1", name: "Customer One" },
      ]);

      const Page = (await import("@/app/(dashboard)/dashboard/mailboxes/page")).default;
      const jsx = await Page({ searchParams: Promise.resolve({}) });

      expect(jsx).toBeDefined();
    });
  });

  // ── profiles/page.tsx (lines 12-13, 63-64) ────────────────────────────

  describe("ProfilesPage — parseCommaSeparated & customer mapping", () => {
    it("maps customers in JSX (lines 63-64)", async () => {
      profileRepoMock.findProfilesPaginated.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 25,
      });
      profileRepoMock.countProfilesByGenderGroup.mockResolvedValue({});
      customerRepoMock.findAllCustomers.mockResolvedValue([
        { id: "c1", name: "Customer One" },
      ]);

      const Page = (await import("@/app/(dashboard)/dashboard/profiles/page")).default;
      const jsx = await Page({ searchParams: Promise.resolve({ gender: "MALE,FEMALE" }) });

      expect(jsx).toBeDefined();
    });

    it("exercises parseCommaSeparated with undefined (lines 12-13)", async () => {
      profileRepoMock.findProfilesPaginated.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 25,
      });
      profileRepoMock.countProfilesByGenderGroup.mockResolvedValue({});
      customerRepoMock.findAllCustomers.mockResolvedValue([]);

      const Page = (await import("@/app/(dashboard)/dashboard/profiles/page")).default;
      const jsx = await Page({ searchParams: Promise.resolve({}) });
      expect(jsx).toBeDefined();
    });
  });

  // ── warmup-strategies/page.tsx (lines 27-28) ──────────────────────────

  describe("WarmupStrategiesPage — customer mapping", () => {
    it("maps customers (lines 27-28)", async () => {
      warmupStrategyRepoMock.findAllWarmupStrategies.mockResolvedValue([{ id: "ws1" }]);
      customerRepoMock.findAllCustomers.mockResolvedValue([
        { id: "c1", name: "Customer One" },
      ]);
      tagRepoMock.findAllTags.mockResolvedValue([{ id: "t1", label: "VIP" }]);

      const Page = (await import("@/app/(dashboard)/dashboard/warmup-strategies/page")).default;
      const jsx = await Page();

      expect(jsx).toBeDefined();
    });
  });

  // ── domains/page.tsx (lines 13-14, 75-76) ─────────────────────────────

  describe("DomainsPage — parseCommaSeparated & customer mapping", () => {
    it("maps customers in JSX (lines 75-76)", async () => {
      domainRepoMock.findDomainsPaginated.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 25,
      });
      domainRepoMock.countDomainsByNsStatusGroup.mockResolvedValue({});
      domainRepoMock.countDomainsByDnsStatusGroup.mockResolvedValue({});
      customerRepoMock.findAllCustomers.mockResolvedValue([
        { id: "c1", name: "Customer One" },
      ]);

      const Page = (await import("@/app/(dashboard)/dashboard/domains/page")).default;
      const jsx = await Page({
        searchParams: Promise.resolve({ nsStatus: "ACTIVE,PENDING", dnsStatus: "VERIFIED" }),
      });

      expect(jsx).toBeDefined();
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 4. CRON ROUTE TESTS
// ═════════════════════════════════════════════════════════════════════════════

describe("Cron — health-summary route (lines 49-50)", () => {
  // Polyfill global Request if not available (JSDOM doesn't have it)
  const OriginalRequest = globalThis.Request;
  beforeEach(() => {
    if (typeof globalThis.Request === "undefined") {
      (globalThis as any).Request = class MockRequest {
        url: string;
        headers: Map<string, string>;
        constructor(url: string, init?: { headers?: Record<string, string> }) {
          this.url = url;
          this.headers = new Map(Object.entries(init?.headers ?? {}));
        }
        get(name: string) { return this.headers.get(name) ?? null; }
      };
      // Make headers.get work via the instance
      (globalThis as any).Request.prototype.headers = {
        get: function(this: any, name: string) { return null; },
      };
    }
  });
  afterAll(() => {
    if (OriginalRequest === undefined) {
      delete (globalThis as any).Request;
    }
  });

  it("returns success with processed count and logs snapshot deletion", async () => {
    healthDashboardService.populateDailySummaries.mockResolvedValue(5);
    healthRepoMock.deleteSnapshotsOlderThan.mockResolvedValue(12);

    const consoleLogSpy = jest.spyOn(console, "log").mockImplementation(() => {});

    const { GET } = await import("@/app/api/cron/health-summary/route");
    const request = new Request("http://localhost/api/cron/health-summary", {
      headers: { authorization: `Bearer ${process.env.CRON_SECRET ?? "test-secret"}` },
    });

    // Set env for auth
    const origSecret = process.env.CRON_SECRET;
    process.env.CRON_SECRET = "test-secret";
    const requestWithAuth = new Request("http://localhost/api/cron/health-summary", {
      headers: { authorization: "Bearer test-secret" },
    });

    const response = await GET(requestWithAuth);
    const data = await response.json();

    expect(data.success).toBe(true);
    expect(data.processed).toBe(5);
    expect(consoleLogSpy).toHaveBeenCalledWith(
      expect.stringContaining("Deleted 12 snapshots"),
    );

    consoleLogSpy.mockRestore();
    process.env.CRON_SECRET = origSecret;
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// 5. LIB TESTS
// ═════════════════════════════════════════════════════════════════════════════

describe("Lib — uncovered lines", () => {
  // ── totp.ts (lines 23-26: UTF-8 fallback) ─────────────────────────────

  describe("totp — resolveSecret UTF-8 fallback", () => {
    it("handles non-base32 string as UTF-8 (lines 23-26)", () => {
      // Unmock totp so we use the real implementation
      const actualTotp = jest.requireActual("@/lib/totp") as {
        generateTotpCode: (secret: string) => { code: string; remainingSeconds: number };
      };

      // A string that doesn't match base32 pattern → falls through to UTF-8
      const result = actualTotp.generateTotpCode("this-is-not-base32!!!");
      expect(result.code).toHaveLength(6);
      expect(result.remainingSeconds).toBeGreaterThan(0);
    });
  });

  // ── validators/reply.ts (lines 33-36: attachment size validation) ──────

  describe("reply validators — attachment size limit", () => {
    it("rejects attachment exceeding 5 MB (lines 33-36)", () => {
      const actualValidators = jest.requireActual("@/lib/validators/reply") as {
        composeEmailSchema: { parse: (data: unknown) => unknown };
      };

      // Create a base64 string that exceeds 5 MB (5 * 1024 * 1024 = 5242880 bytes)
      // base64 ratio is ~4/3, so we need ~7 million chars
      const hugeContent = "A".repeat(7_200_000);

      expect(() =>
        actualValidators.composeEmailSchema.parse({
          mailboxId: "mb1",
          to: "test@test.com",
          subject: "Test",
          htmlBody: "<p>test</p>",
          attachments: [
            {
              filename: "big.pdf",
              contentType: "application/pdf",
              content: hugeContent,
            },
          ],
        }),
      ).toThrow();
    });

    it("accepts attachment under 5 MB", () => {
      const actualValidators = jest.requireActual("@/lib/validators/reply") as {
        composeEmailSchema: { parse: (data: unknown) => unknown };
      };

      const result = actualValidators.composeEmailSchema.parse({
        mailboxId: "mb1",
        to: "test@test.com",
        subject: "Test",
        htmlBody: "<p>test</p>",
        attachments: [
          {
            filename: "small.txt",
            contentType: "text/plain",
            content: "aGVsbG8=",
          },
        ],
      });

      expect(result).toBeDefined();
    });
  });
});
