/**
 * Health Views Service Tests — Sparklines, heatmaps, and paginated health views
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/health-views.repository");

import {
  getSparklines,
  getHeatmap,
  getAllMailboxesHealth,
  getMailboxesHealthPaginated,
} from "./health-views.service";

const healthViewsRepo = require("@/repositories/health-views.repository") as {
  getSparklineData: jest.Mock<any>;
  getHeatmapData: jest.Mock<any>;
  findAllMailboxesWithHealth: jest.Mock<any>;
  findMailboxesHealthPaginated: jest.Mock<any>;
};

describe("HealthViewsService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── getSparklines ─────────────────────────────────────────────────────────

  describe("getSparklines", () => {
    it("should return sparkline data grouped by mailbox", async () => {
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map([
        ["mb_1", [{ date: "2026-02-18", score: 0.9 }, { date: "2026-02-19", score: 0.85 }]],
        ["mb_2", [{ date: "2026-02-18", score: 0.95 }]],
      ]));

      const result = await getSparklines(["mb_1", "mb_2"]);

      expect(result.get("mb_1")).toHaveLength(2);
      expect(result.get("mb_2")).toHaveLength(1);
    });

    it("should return empty map for empty input", async () => {
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map());

      const result = await getSparklines([]);

      expect(result.size).toBe(0);
    });
  });

  // ─── getHeatmap ────────────────────────────────────────────────────────────

  describe("getHeatmap", () => {
    it("should return 14-day heatmap data", async () => {
      healthViewsRepo.getHeatmapData.mockResolvedValue([
        { date: "2026-02-18", mailboxId: "mb_1", score: 0.9 },
        { date: "2026-02-19", mailboxId: "mb_1", score: 0.7 },
      ]);

      const result = await getHeatmap("user_1");

      expect(result).toHaveLength(2);
    });
  });

  // ─── getAllMailboxesHealth ──────────────────────────────────────────────────

  describe("getAllMailboxesHealth", () => {
    it("should combine mailbox data with sparklines", async () => {
      healthViewsRepo.findAllMailboxesWithHealth.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "a@example.com",
          healthScore: 0.9,
          isDegraded: false,
          lastHealthCheck: null,
          domain: { name: "example.com" },
          sequencerMailboxes: [{ warmupStartedAt: null, sequencer: { type: "GSUITE" } }],
          healthSnapshots: [],
        },
      ]);
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map([
        ["mb_1", [{ date: "2026-02-19", score: 0.9 }]],
      ]));

      const result = await getAllMailboxesHealth("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].emailAddress).toBe("a@example.com");
    });
  });

  // ─── getMailboxesHealthPaginated ───────────────────────────────────────────

  describe("getMailboxesHealthPaginated", () => {
    it("should return paginated results", async () => {
      healthViewsRepo.findMailboxesHealthPaginated.mockResolvedValue({
        items: [{
          id: "mb_1",
          emailAddress: "a@example.com",
          healthScore: null,
          isDegraded: false,
          lastHealthCheck: null,
          domain: { name: "example.com" },
          sequencerMailboxes: [],
          healthSnapshots: [],
        }],
        total: 50,
        page: 1,
        pageSize: 25,
      });
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map());

      const result = await getMailboxesHealthPaginated("user_1", {
        page: 1,
      });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(50);
      expect(result.hasMore).toBe(true);
    });

    it("should indicate no more pages when on last page", async () => {
      healthViewsRepo.findMailboxesHealthPaginated.mockResolvedValue({
        items: [{
          id: "mb_1",
          emailAddress: "a@example.com",
          healthScore: null,
          isDegraded: false,
          lastHealthCheck: null,
          domain: { name: "example.com" },
          sequencerMailboxes: [],
          healthSnapshots: [],
        }],
        total: 1,
        page: 1,
        pageSize: 25,
      });
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map());

      const result = await getMailboxesHealthPaginated("user_1", {
        page: 1,
      });

      expect(result.hasMore).toBe(false);
    });
  });
});
