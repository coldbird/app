/**
 * Warmup Strategy Actions Tests — CRUD + push to all mailboxes
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/warmup-strategy.service");

import {
  createWarmupStrategyAction,
  updateWarmupStrategyAction,
  deleteWarmupStrategyAction,
  applyStrategyToAllMailboxesAction,
  getStrategyMailboxLinksAction,
  applyStrategyToSingleMailboxAction,
} from "./warmup-strategy.actions";

import { mockSession } from "@/test-utils/action-helpers";

const strategyService = require("@/services/warmup-strategy.service") as {
  addWarmupStrategy: jest.Mock<any>;
  editWarmupStrategy: jest.Mock<any>;
  removeWarmupStrategy: jest.Mock<any>;
  pushStrategyToAllMailboxes: jest.Mock<any>;
  getStrategyMailboxLinks: jest.Mock<any>;
  pushStrategyToSingleLink: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("WarmupStrategyActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("createWarmupStrategyAction", () => {
    it("should create strategy with valid data", async () => {
      strategyService.addWarmupStrategy.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("name", "Aggressive Warmup");
      formData.set("dailyWarmupLimit", "50");
      formData.set("incrementPerDay", "5");
      formData.set("openRate", "60");
      formData.set("replyRate", "30");
      formData.set("spamProtection", "50");

      const result = await createWarmupStrategyAction(INIT, formData);

      expect(result.success).toBe(true);
    });
  });

  describe("updateWarmupStrategyAction", () => {
    it("should update strategy with tagIds present but empty (|| '[]' fallback)", async () => {
      strategyService.editWarmupStrategy.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "ws_1");
      formData.set("name", "Updated");
      formData.set("tagIds", ""); // has("tagIds") true, but empty string → || '[]' fallback

      const result = await updateWarmupStrategyAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should pass undefined for tagIds when field is absent (formData.has false branch)", async () => {
      strategyService.editWarmupStrategy.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "ws_1");
      formData.set("name", "Updated");
      // tagIds NOT set → formData.has("tagIds") false → undefined

      const result = await updateWarmupStrategyAction(INIT, formData);

      expect(result.success).toBe(true);
    });
  });

  describe("deleteWarmupStrategyAction", () => {
    it("should delete strategy", async () => {
      strategyService.removeWarmupStrategy.mockResolvedValue({ success: true });

      const result = await deleteWarmupStrategyAction("ws_1");

      expect(result.success).toBe(true);
    });
  });

  describe("applyStrategyToAllMailboxesAction", () => {
    it("should push strategy config to all connected mailboxes", async () => {
      strategyService.pushStrategyToAllMailboxes.mockResolvedValue({
        success: true,
        data: { updated: 5, failed: 0 },
      });

      const result = await applyStrategyToAllMailboxesAction("ws_1");

      expect(result.success).toBe(true);
      expect(result.data?.updated).toBe(5);
    });
  });

  describe("getStrategyMailboxLinksAction", () => {
    it("should return linked mailboxes", async () => {
      strategyService.getStrategyMailboxLinks.mockResolvedValue({
        success: true,
        data: [
          { linkId: "link_1", emailAddress: "a@example.com", sequencerType: "INSTANTLY" },
        ],
      });

      const result = await getStrategyMailboxLinksAction("ws_1");

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
    });
  });

  describe("applyStrategyToSingleMailboxAction", () => {
    it("should apply strategy to a single link", async () => {
      strategyService.pushStrategyToSingleLink.mockResolvedValue({ success: true });

      const result = await applyStrategyToSingleMailboxAction("ws_1", "link_1");

      expect(result.success).toBe(true);
    });
  });
});
