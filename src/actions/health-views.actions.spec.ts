/**
 * Health Views Actions Tests — Sparklines, heatmaps, paginated views
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/health-views.service");

import {
  getSparklinesAction,
  getHeatmapAction,
  getAllMailboxesAction,
  getMailboxesHealthPaginatedAction,
} from "./health-views.actions";

import { mockSession } from "@/test-utils/action-helpers";

const healthViews = require("@/services/health-views.service") as {
  getSparklines: jest.Mock<any>;
  getHeatmap: jest.Mock<any>;
  getAllMailboxesHealth: jest.Mock<any>;
  getMailboxesHealthPaginated: jest.Mock<any>;
};

describe("HealthViewsActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("getSparklinesAction", () => {
    it("should return sparkline data as Record", async () => {
      const sparkMap = new Map([
        ["mb_1", [{ date: "2026-02-19", score: 0.9 }]],
      ]);
      healthViews.getSparklines.mockResolvedValue(sparkMap);

      const result = await getSparklinesAction(["mb_1"]);

      expect(result.success).toBe(true);
    });
  });

  describe("getHeatmapAction", () => {
    it("should return heatmap cells", async () => {
      healthViews.getHeatmap.mockResolvedValue([
        { date: "2026-02-19", mailboxId: "mb_1", score: 0.9 },
      ]);

      const result = await getHeatmapAction();

      expect(result.success).toBe(true);
    });
  });

  describe("getAllMailboxesAction", () => {
    it("should return all mailboxes with health", async () => {
      healthViews.getAllMailboxesHealth.mockResolvedValue([
        { id: "mb_1", emailAddress: "a@example.com", healthScore: 0.9 },
      ]);

      const result = await getAllMailboxesAction();

      expect(result.success).toBe(true);
    });
  });

  describe("getMailboxesHealthPaginatedAction", () => {
    it("should return paginated health data", async () => {
      healthViews.getMailboxesHealthPaginated.mockResolvedValue({
        items: [],
        total: 0,
        page: 1,
        pageSize: 25,
        hasMore: false,
      });

      const result = await getMailboxesHealthPaginatedAction({
        page: 1,
        pageSize: 25,
      });

      expect(result.success).toBe(true);
    });
  });
});
