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

  // ─── toHealthItem — branch coverage (null coalescing) ─────────────────────

  describe("toHealthItem branch coverage", () => {
    it("should return null for lastHealthCheck when it is null", async () => {
      healthViewsRepo.findAllMailboxesWithHealth.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "a@example.com",
          healthScore: null,
          isDegraded: false,
          lastHealthCheck: null,
          domain: { name: "example.com" },
          sequencerMailboxes: [],
          healthSnapshots: [],
        },
      ]);
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map());

      const result = await getAllMailboxesHealth("user_1");

      expect(result[0].lastHealthCheck).toBeNull();
      expect(result[0].provider).toBeNull();
      expect(result[0].warmupStartedAt).toBeNull();
      expect(result[0].accountStatus).toBeNull();
      expect(result[0].sparkline).toEqual([]);
    });

    it("should format lastHealthCheck as ISO string when present", async () => {
      const checkDate = new Date("2026-02-19T12:00:00Z");
      healthViewsRepo.findAllMailboxesWithHealth.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "a@example.com",
          healthScore: 0.9,
          isDegraded: false,
          lastHealthCheck: checkDate,
          domain: { name: "example.com" },
          sequencerMailboxes: [
            { warmupStartedAt: new Date("2026-01-01"), sequencer: { type: "INSTANTLY" } },
          ],
          healthSnapshots: [{ accountStatus: "active" }],
        },
      ]);
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map([
        ["mb_1", [{ date: "2026-02-19", score: 0.9 }]],
      ]));

      const result = await getAllMailboxesHealth("user_1");

      expect(result[0].lastHealthCheck).toBe(checkDate.toISOString());
      expect(result[0].provider).toBe("INSTANTLY");
      expect(result[0].warmupStartedAt).toBe(new Date("2026-01-01").toISOString());
      expect(result[0].accountStatus).toBe("active");
      expect(result[0].sparkline).toHaveLength(1);
    });

    it("should handle sequencer without warmupStartedAt", async () => {
      healthViewsRepo.findAllMailboxesWithHealth.mockResolvedValue([
        {
          id: "mb_1",
          emailAddress: "a@example.com",
          healthScore: 0.8,
          isDegraded: false,
          lastHealthCheck: new Date(),
          domain: { name: "example.com" },
          sequencerMailboxes: [
            { warmupStartedAt: null, sequencer: { type: "INSTANTLY" } },
          ],
          healthSnapshots: [{ accountStatus: null }],
        },
      ]);
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map());

      const result = await getAllMailboxesHealth("user_1");

      expect(result[0].provider).toBe("INSTANTLY");
      expect(result[0].warmupStartedAt).toBeNull();
      expect(result[0].accountStatus).toBeNull();
    });
  });

  // ─── getMailboxesHealthPaginated — branch coverage ─────────────────

  describe("getMailboxesHealthPaginated — branch coverage", () => {
    it("should return hasMore=false when items fit in one page", async () => {
      healthViewsRepo.findMailboxesHealthPaginated.mockResolvedValue({
        items: [
          {
            id: "mb_1",
            emailAddress: "a@example.com",
            healthScore: 0.9,
            isDegraded: false,
            lastHealthCheck: null,
            domain: { name: "example.com" },
            sequencerMailboxes: [],
            healthSnapshots: [],
          },
        ],
        total: 1,
        page: 1,
        pageSize: 25,
      });
      healthViewsRepo.getSparklineData.mockResolvedValue(new Map());

      const result = await getMailboxesHealthPaginated("user_1", { page: 1 });

      expect(result.hasMore).toBe(false);
      expect(result.items).toHaveLength(1);
    });

    it("should return hasMore=true when more items exist beyond current page", async () => {
      healthViewsRepo.findMailboxesHealthPaginated.mockResolvedValue({
        items: [
          {
            id: "mb_1",
            emailAddress: "a@example.com",
            healthScore: 0.9,
            isDegraded: false,
            lastHealthCheck: new Date("2026-01-15"),
            domain: { name: "example.com" },
            sequencerMailboxes: [
              { warmupStartedAt: new Date("2026-01-01"), sequencer: { type: "INSTANTLY" } },
            ],
            healthSnapshots: [{ accountStatus: "active" }],
          },
        ],
        total: 50,
        page: 1,
        pageSize: 25,
      });
      healthViewsRepo.getSparklineData.mockResolvedValue(
        new Map([["mb_1", [0.8, 0.85, 0.9]]]),
      );

      const result = await getMailboxesHealthPaginated("user_1", { page: 1 });

      expect(result.hasMore).toBe(true);
      expect(result.items[0].sparkline).toEqual([0.8, 0.85, 0.9]);
      expect(result.items[0].accountStatus).toBe("active");
      expect(result.items[0].warmupStartedAt).toBeDefined();
      expect(result.items[0].lastHealthCheck).toBeDefined();
    });
  });
});
