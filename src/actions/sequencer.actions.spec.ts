/**
 * Sequencer Actions Tests — CRUD + mailbox connection + warmup management
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/sequencer.service");
jest.mock("@/services/warmup-overrides.service");

import {
  createSequencerAction,
  updateSequencerAction,
  deleteSequencerAction,
  revalidateSequencerAction,
  connectMailboxToSequencerAction,
  disconnectMailboxFromSequencerAction,
  enableMailboxWarmupAction,
  disableMailboxWarmupAction,
  updateMailboxWarmupConfigAction,
  clearMailboxWarmupOverridesAction,
  getMailboxWarmupOverridesAction,
} from "./sequencer.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

const sequencerService = require("@/services/sequencer.service") as {
  addSequencer: jest.Mock<any>;
  editSequencer: jest.Mock<any>;
  removeSequencer: jest.Mock<any>;
  revalidateSequencer: jest.Mock<any>;
  connectMailboxToSequencer: jest.Mock<any>;
  disconnectMailboxFromSequencer: jest.Mock<any>;
  enableMailboxWarmup: jest.Mock<any>;
  disableMailboxWarmup: jest.Mock<any>;
  updateMailboxWarmupConfig: jest.Mock<any>;
};

const warmupOverrides = require("@/services/warmup-overrides.service") as {
  clearWarmupOverrides: jest.Mock<any>;
  getWarmupOverrides: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("SequencerActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("createSequencerAction", () => {
    it("should create sequencer with valid data", async () => {
      sequencerService.addSequencer.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("name", "My Instantly");
      formData.set("type", "INSTANTLY");
      formData.set("apiKey", "valid-api-key-12345");
      formData.set("isGlobal", "true");

      const result = await createSequencerAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with empty API key", async () => {
      const formData = new FormData();
      formData.set("name", "My Sequencer");
      formData.set("type", "INSTANTLY");
      formData.set("apiKey", "");

      const result = await createSequencerAction(INIT, formData);

      expect(result.success).toBe(false);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const formData = new FormData();
      formData.set("name", "Test");
      formData.set("type", "INSTANTLY");
      formData.set("apiKey", "key");

      const result = await createSequencerAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  describe("deleteSequencerAction", () => {
    it("should delete sequencer", async () => {
      sequencerService.removeSequencer.mockResolvedValue({ success: true });

      const result = await deleteSequencerAction("seq_1");

      expect(result.success).toBe(true);
    });
  });

  describe("revalidateSequencerAction", () => {
    it("should revalidate sequencer API key", async () => {
      sequencerService.revalidateSequencer.mockResolvedValue({ success: true });

      const result = await revalidateSequencerAction("seq_1");

      expect(result.success).toBe(true);
    });
  });

  describe("connectMailboxToSequencerAction", () => {
    it("should connect mailbox to sequencer", async () => {
      sequencerService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const result = await connectMailboxToSequencerAction("mb_1", "seq_1");

      expect(result.success).toBe(true);
    });
  });

  describe("disconnectMailboxFromSequencerAction", () => {
    it("should disconnect mailbox from sequencer", async () => {
      sequencerService.disconnectMailboxFromSequencer.mockResolvedValue({ success: true });

      const result = await disconnectMailboxFromSequencerAction("mb_1", "seq_1");

      expect(result.success).toBe(true);
    });
  });

  describe("enableMailboxWarmupAction", () => {
    it("should enable warmup", async () => {
      sequencerService.enableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await enableMailboxWarmupAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("disableMailboxWarmupAction", () => {
    it("should disable warmup", async () => {
      sequencerService.disableMailboxWarmup.mockResolvedValue({ success: true });

      const result = await disableMailboxWarmupAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("updateMailboxWarmupConfigAction", () => {
    it("should update warmup config", async () => {
      sequencerService.updateMailboxWarmupConfig.mockResolvedValue({ success: true });

      const result = await updateMailboxWarmupConfigAction("mb_1", {
        dailyWarmupLimit: 40,
        incrementPerDay: 2,
        disableSlowRamp: false,
        openRate: 50,
        replyRate: 30,
        spamProtection: 50,
        markImportant: 1,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
      });

      expect(result.success).toBe(true);
    });
  });

  describe("clearMailboxWarmupOverridesAction", () => {
    it("should clear warmup overrides", async () => {
      warmupOverrides.clearWarmupOverrides.mockResolvedValue({ success: true });

      const result = await clearMailboxWarmupOverridesAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("getMailboxWarmupOverridesAction", () => {
    it("should get current overrides", async () => {
      warmupOverrides.getWarmupOverrides.mockResolvedValue({
        success: true,
        data: { warmupDailyLimit: 50, warmupHasOverrides: true },
      });

      const result = await getMailboxWarmupOverridesAction("mb_1");

      expect(result.success).toBe(true);
    });

    it("should return error when mailbox not found (overrides null branch)", async () => {
      warmupOverrides.getWarmupOverrides.mockResolvedValue(null);

      const result = await getMailboxWarmupOverridesAction("mb_nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });
  });
});
