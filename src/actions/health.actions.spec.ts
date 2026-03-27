/**
 * Health Actions Tests — Dashboard + admin health management
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/health-check.service");
jest.mock("@/services/health-suspend.service");
jest.mock("@/services/health-dashboard.service");
jest.mock("@/services/health-diagnosis.service");
jest.mock("@/services/health-provider.service");

import {
  getHealthDashboardAction,
  getHealthSettingsAction,
  updateHealthSettingsAction,
  customerSuspendMailboxAction,
  getHealthAnalyticsAction,
  getMailboxHealthHistoryAction,
  getAdminHealthDashboardAction,
  runManualHealthCheckAction,
  suspendMailboxAction,
  recoverMailboxAction,
  suspendDomainAction,
  getDegradedMailboxesAction,
  getMailboxOptionsAction,
  getDiagnosisAction,
  getProviderComparisonAction,
} from "./health.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const healthDashboard = require("@/services/health-dashboard.service") as {
  getHealthDashboard: jest.Mock<any>;
  getMailboxHealthHistory: jest.Mock<any>;
  getHealthSettings: jest.Mock<any>;
  updateHealthSettings: jest.Mock<any>;
  getHealthAnalytics: jest.Mock<any>;
  getMailboxOptionsForUser: jest.Mock<any>;
};

const healthCheck = require("@/services/health-check.service") as {
  runHealthCheck: jest.Mock<any>;
  runSingleMailboxCheck: jest.Mock<any>;
};

const healthSuspend = require("@/services/health-suspend.service") as {
  suspendMailbox: jest.Mock<any>;
  recoverMailbox: jest.Mock<any>;
  suspendDomain: jest.Mock<any>;
  customerSuspendMailbox: jest.Mock<any>;
};

const healthDiagnosis = require("@/services/health-diagnosis.service") as {
  diagnoseDegradedMailboxes: jest.Mock<any>;
};

const healthProvider = require("@/services/health-provider.service") as {
  getProviderComparison: jest.Mock<any>;
};

describe("HealthActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("getHealthDashboardAction", () => {
    it("should return dashboard data when authenticated", async () => {
      healthDashboard.getHealthDashboard.mockResolvedValue({
        summary: { totalActive: 10, totalDegraded: 0, totalHealthy: 10, degradedDomains: 0 },
        degradedMailboxes: [],
        degradedDomains: [],
      });

      const result = await getHealthDashboardAction();

      expect(result.success).toBe(true);
      expect(result.data?.summary.totalActive).toBe(10);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await getHealthDashboardAction();

      expect(result.success).toBe(false);
    });
  });

  describe("getHealthSettingsAction", () => {
    it("should return user health settings", async () => {
      healthDashboard.getHealthSettings.mockResolvedValue({
        autoSuspend: false,
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
      });

      const result = await getHealthSettingsAction();

      expect(result.success).toBe(true);
    });
  });

  describe("updateHealthSettingsAction", () => {
    it("should update health settings with valid data", async () => {
      healthDashboard.updateHealthSettings.mockResolvedValue(undefined);

      const result = await updateHealthSettingsAction({
        autoSuspend: true,
        inboxRateThreshold: 0.85,
        domainDegradationRatio: 0.6,
      });

      expect(result.success).toBe(true);
    });
  });

  describe("customerSuspendMailboxAction", () => {
    it("should suspend mailbox for customer", async () => {
      healthSuspend.customerSuspendMailbox.mockResolvedValue({ success: true });

      const result = await customerSuspendMailboxAction({ mailboxId: "mb_1" });

      expect(result.success).toBe(true);
    });
  });

  describe("getHealthAnalyticsAction", () => {
    it("should return analytics data", async () => {
      healthDashboard.getHealthAnalytics.mockResolvedValue({
        current: { avgInboxRate: 0.92 },
        trends: {},
      });

      const result = await getHealthAnalyticsAction({});

      expect(result.success).toBe(true);
    });
  });

  // ─── getMailboxHealthHistoryAction ──────────────────────────────────────

  describe("getMailboxHealthHistoryAction", () => {
    it("should return health history for mailbox", async () => {
      healthDashboard.getMailboxHealthHistory.mockResolvedValue([
        { date: "2026-02-01", inboxRate: 0.95 },
      ]);

      const formData = new FormData();
      formData.set("mailboxId", "mb_1");

      const result = await getMailboxHealthHistoryAction(
        { success: false },
        formData,
      );

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should handle optional from/to dates", async () => {
      healthDashboard.getMailboxHealthHistory.mockResolvedValue([]);

      const formData = new FormData();
      formData.set("mailboxId", "mb_1");
      formData.set("from", "2026-01-01");
      formData.set("to", "2026-02-01");

      const result = await getMailboxHealthHistoryAction(
        { success: false },
        formData,
      );

      expect(result.success).toBe(true);
    });

    it("should fail without mailboxId", async () => {
      const formData = new FormData();

      const result = await getMailboxHealthHistoryAction(
        { success: false },
        formData,
      );

      expect(result.success).toBe(false);
    });
  });

  // ─── getAdminHealthDashboardAction ──────────────────────────────────────

  describe("getAdminHealthDashboardAction", () => {
    it("should return admin dashboard data (no userId filter)", async () => {
      healthDashboard.getHealthDashboard.mockResolvedValue({
        summary: { totalActive: 100, totalDegraded: 5, totalHealthy: 95, degradedDomains: 2 },
        degradedMailboxes: [],
        degradedDomains: [],
      });

      const result = await getAdminHealthDashboardAction();

      expect(result.success).toBe(true);
      expect(healthDashboard.getHealthDashboard).toHaveBeenCalled();
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getAdminHealthDashboardAction();

      expect(result.success).toBe(false);
    });
  });

  // ─── runManualHealthCheckAction ─────────────────────────────────────────

  describe("runManualHealthCheckAction", () => {
    it("should run full health check without mailboxId", async () => {
      healthCheck.runHealthCheck.mockResolvedValue({ success: true });

      const result = await runManualHealthCheckAction({});

      expect(result.success).toBe(true);
      expect(healthCheck.runHealthCheck).toHaveBeenCalled();
      expect(healthCheck.runSingleMailboxCheck).not.toHaveBeenCalled();
    });

    it("should run single mailbox check with mailboxId", async () => {
      healthCheck.runSingleMailboxCheck.mockResolvedValue({ success: true });

      const result = await runManualHealthCheckAction({ mailboxId: "mb_1" });

      expect(result.success).toBe(true);
      expect(healthCheck.runSingleMailboxCheck).toHaveBeenCalledWith("mb_1");
      expect(healthCheck.runHealthCheck).not.toHaveBeenCalled();
    });

    it("should return error when health check fails", async () => {
      healthCheck.runHealthCheck.mockResolvedValue({
        success: false,
        error: "Health check service error",
      });

      const result = await runManualHealthCheckAction({});

      expect(result.success).toBe(false);
      expect(result.error).toBe("Health check service error");
    });
  });

  // ─── suspendMailboxAction (admin) ───────────────────────────────────────

  describe("suspendMailboxAction", () => {
    it("should suspend mailbox with valid data", async () => {
      healthSuspend.suspendMailbox.mockResolvedValue({ success: true });

      const result = await suspendMailboxAction({ mailboxId: "mb_1" });

      expect(result.success).toBe(true);
      expect(healthSuspend.suspendMailbox).toHaveBeenCalledWith("mb_1");
    });

    it("should fail with missing mailboxId", async () => {
      const result = await suspendMailboxAction({});

      expect(result.success).toBe(false);
    });

    it("should fail with invalid mailboxId type", async () => {
      const result = await suspendMailboxAction({ mailboxId: 123 });

      expect(result.success).toBe(false);
    });
  });

  // ─── recoverMailboxAction ──────────────────────────────────────────────

  describe("recoverMailboxAction", () => {
    it("should recover mailbox with valid data", async () => {
      healthSuspend.recoverMailbox.mockResolvedValue({ success: true });

      const result = await recoverMailboxAction({ mailboxId: "mb_1" });

      expect(result.success).toBe(true);
      expect(healthSuspend.recoverMailbox).toHaveBeenCalledWith("mb_1");
    });

    it("should fail with missing mailboxId", async () => {
      const result = await recoverMailboxAction({});

      expect(result.success).toBe(false);
    });
  });

  // ─── suspendDomainAction ───────────────────────────────────────────────

  describe("suspendDomainAction", () => {
    it("should suspend domain with valid data", async () => {
      healthSuspend.suspendDomain.mockResolvedValue({
        success: true,
        data: { count: 5 },
      });

      const result = await suspendDomainAction({ domainId: "dom_1" });

      expect(result.success).toBe(true);
      expect(result.data?.count).toBe(5);
    });

    it("should fail with missing domainId", async () => {
      const result = await suspendDomainAction({});

      expect(result.success).toBe(false);
    });
  });

  // ─── getDegradedMailboxesAction ────────────────────────────────────────

  describe("getDegradedMailboxesAction", () => {
    it("should return degraded mailboxes", async () => {
      healthDashboard.getHealthDashboard.mockResolvedValue({
        summary: {},
        degradedMailboxes: [{ id: "mb_1", emailAddress: "degraded@test.com" }],
        degradedDomains: [],
      });

      const result = await getDegradedMailboxesAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getDegradedMailboxesAction();

      expect(result.success).toBe(false);
    });
  });

  // ─── getMailboxOptionsAction ───────────────────────────────────────────

  describe("getMailboxOptionsAction", () => {
    it("should return mailbox options", async () => {
      healthDashboard.getMailboxOptionsForUser.mockResolvedValue([
        { id: "mb_1", emailAddress: "test@example.com", domainId: "dom_1" },
      ]);

      const result = await getMailboxOptionsAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should filter by domainId when provided", async () => {
      healthDashboard.getMailboxOptionsForUser.mockResolvedValue([]);

      const result = await getMailboxOptionsAction({ domainId: "dom_1" });

      expect(result.success).toBe(true);
      expect(healthDashboard.getMailboxOptionsForUser).toHaveBeenCalledWith("user_1", "dom_1", undefined, undefined);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getMailboxOptionsAction();

      expect(result.success).toBe(false);
    });
  });

  // ─── getDiagnosisAction ────────────────────────────────────────────────

  describe("getDiagnosisAction", () => {
    it("should return diagnosis data", async () => {
      healthDiagnosis.diagnoseDegradedMailboxes.mockResolvedValue([
        {
          mailboxId: "mb_1",
          emailAddress: "test@example.com",
          domainName: "example.com",
          healthScore: 60,
          diagnoses: [
            {
              ruleId: "low-inbox-rate",
              severity: "critical",
              title: "Low inbox rate",
              description: "Inbox rate below threshold",
              recommendation: "Check DNS settings",
            },
          ],
        },
      ]);

      const result = await getDiagnosisAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect((result.data as readonly unknown[])[0]).toHaveProperty("diagnoses");
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getDiagnosisAction();

      expect(result.success).toBe(false);
    });
  });

  // ─── getProviderComparisonAction ───────────────────────────────────────

  describe("getProviderComparisonAction", () => {
    it("should return provider comparison metrics", async () => {
      healthProvider.getProviderComparison.mockResolvedValue([
        {
          provider: "INSTANTLY",
          mailboxCount: 50,
          avgInboxRate: 0.92,
          avgSpamRate: 0.05,
          avgHealthScore: 85,
          totalSent: 5000,
          totalReplied: 500,
          replyRate: 0.1,
          avgWarmupScore: 90,
          degradedCount: 2,
        },
      ]);

      const result = await getProviderComparisonAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getProviderComparisonAction();

      expect(result.success).toBe(false);
    });

    it("should pass filters to service", async () => {
      healthProvider.getProviderComparison.mockResolvedValue([]);

      const filters = { customerId: "c-1", domainId: "d-1" };
      await getProviderComparisonAction(filters);

      expect(healthProvider.getProviderComparison).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining(filters),
      );
    });
  });

  // ─── getHealthAnalyticsAction edge cases ───────────────────────────────

  describe("getHealthAnalyticsAction edge cases", () => {
    it("should pass granularity and date range", async () => {
      healthDashboard.getHealthAnalytics.mockResolvedValue({
        points: [],
        trends: null,
        granularity: "week",
        from: "2026-01-01",
        to: "2026-02-01",
      });

      const result = await getHealthAnalyticsAction({
        granularity: "week",
        from: "2026-01-01",
        to: "2026-02-01",
      });

      expect(result.success).toBe(true);
      expect(healthDashboard.getHealthAnalytics).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining({ granularity: "week" }),
      );
    });

    it("should pass domainId and mailboxId filters", async () => {
      healthDashboard.getHealthAnalytics.mockResolvedValue({
        points: [],
        trends: null,
      });

      const result = await getHealthAnalyticsAction({
        domainId: "dom_1",
        mailboxId: "mb_1",
      });

      expect(result.success).toBe(true);
      expect(healthDashboard.getHealthAnalytics).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining({
          domainId: "dom_1",
          mailboxId: "mb_1",
        }),
      );
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getHealthAnalyticsAction({});

      expect(result.success).toBe(false);
    });
  });

  // ─── customerSuspendMailboxAction edge cases ───────────────────────────

  describe("customerSuspendMailboxAction edge cases", () => {
    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await customerSuspendMailboxAction({ mailboxId: "mb_1" });

      expect(result.success).toBe(false);
    });

    it("should fail with invalid data", async () => {
      const result = await customerSuspendMailboxAction({ mailboxId: 123 });

      expect(result.success).toBe(false);
    });
  });

  // ─── updateHealthSettingsAction edge cases ─────────────────────────────

  describe("updateHealthSettingsAction edge cases", () => {
    it("should fail with out-of-range threshold", async () => {
      const result = await updateHealthSettingsAction({
        autoSuspend: true,
        inboxRateThreshold: 0.1, // below min 0.5
        domainDegradationRatio: 0.5,
      });

      expect(result.success).toBe(false);
    });

    it("should fail with out-of-range domain ratio", async () => {
      const result = await updateHealthSettingsAction({
        autoSuspend: true,
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 1.5, // above max 1
      });

      expect(result.success).toBe(false);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await updateHealthSettingsAction({
        autoSuspend: true,
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
      });

      expect(result.success).toBe(false);
    });
  });
});
