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
} from "./health.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const healthDashboard = require("@/services/health-dashboard.service") as {
  getHealthDashboard: jest.Mock<any>;
  getHealthSettings: jest.Mock<any>;
  updateHealthSettings: jest.Mock<any>;
  getHealthAnalytics: jest.Mock<any>;
};

const healthSuspend = require("@/services/health-suspend.service") as {
  customerSuspendMailbox: jest.Mock<any>;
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
});
