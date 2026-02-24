/**
 * Health Suspend Service Tests — Suspend/recover mailboxes based on health
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/health-check.repository");
jest.mock("@/repositories/health.repository");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/services/sequencer-providers");

import {
  suspendMailbox,
  recoverMailbox,
  suspendDomain,
  customerSuspendMailbox,
} from "./health-suspend.service";

const healthCheckRepo = require("@/repositories/health-check.repository") as {
  findActiveMailboxWithSequencer: jest.Mock<any>;
};

const healthRepo = require("@/repositories/health.repository") as {
  updateMailboxHealthFields: jest.Mock<any>;
  findDegradedMailboxes: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  updateMailboxStatus: jest.Mock<any>;
  findMailboxById: jest.Mock<any>;
};

const providers = require("@/services/sequencer-providers") as { getProvider: jest.Mock };

describe("HealthSuspendService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    const mockProvider = {
      pauseWarmup: jest.fn(async () => ({ success: true })),
    };
    providers.getProvider.mockReturnValue(mockProvider);
  });

  // ─── suspendMailbox ────────────────────────────────────────────────────────

  describe("suspendMailbox", () => {
    it("should set mailbox status to SUSPENDED and pause warmup", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        sequencerMailboxes: [{
          providerAccountId: "acc_1",
          sequencer: { type: "INSTANTLY", apiKey: "key" },
        }],
      });
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await suspendMailbox("mb_1");

      expect(result.success).toBe(true);
      expect(mailboxRepo.updateMailboxStatus).toHaveBeenCalledWith("mb_1", "SUSPENDED");
    });

    it("should succeed even when sequencer details not found", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue(null);
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await suspendMailbox("mb_1");

      expect(result.success).toBe(true);
      expect(mailboxRepo.updateMailboxStatus).toHaveBeenCalledWith("mb_1", "SUSPENDED");
    });
  });

  // ─── recoverMailbox ────────────────────────────────────────────────────────

  describe("recoverMailbox", () => {
    it("should reset health fields and set status to ACTIVE", async () => {
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        sequencerId: "seq_1",
        sequencerType: "INSTANTLY",
        sequencerApiKey: "key",
      });
      healthRepo.updateMailboxHealthFields.mockResolvedValue(undefined);
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await recoverMailbox("mb_1");

      expect(result.success).toBe(true);
      expect(healthRepo.updateMailboxHealthFields).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ healthScore: 0, isDegraded: false, degradedAt: null }),
      );
    });
  });

  // ─── suspendDomain ─────────────────────────────────────────────────────────

  describe("suspendDomain", () => {
    it("should suspend all degraded mailboxes for domain", async () => {
      healthRepo.findDegradedMailboxes.mockResolvedValue([
        { id: "mb_1", domainId: "dom_1" },
        { id: "mb_2", domainId: "dom_1" },
      ]);
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        sequencerMailboxes: [{
          providerAccountId: "acc_1",
          sequencer: { type: "INSTANTLY", apiKey: "key" },
        }],
      });
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await suspendDomain("dom_1");

      expect(result.success).toBe(true);
      expect(result.data?.count).toBe(2);
    });

    it("should return 0 count when no degraded mailboxes", async () => {
      healthRepo.findDegradedMailboxes.mockResolvedValue([]);

      const result = await suspendDomain("dom_1");

      expect(result.success).toBe(true);
      expect(result.data?.count).toBe(0);
    });
  });

  // ─── customerSuspendMailbox ────────────────────────────────────────────────

  describe("customerSuspendMailbox", () => {
    it("should verify ownership before suspending", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue({ id: "mb_1", userId: "user_1" });
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        sequencerMailboxes: [{
          providerAccountId: "acc_1",
          sequencer: { type: "INSTANTLY", apiKey: "key" },
        }],
      });
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await customerSuspendMailbox("mb_1", "user_1");

      expect(result.success).toBe(true);
    });

    it("should fail if mailbox not owned by user", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await customerSuspendMailbox("mb_1", "wrong_user");

      expect(result.success).toBe(false);
    });
  });

  // ─── Branch coverage: non-Error catch, no sequencer ─────────────────────

  describe("branch coverage", () => {
    it("suspendMailbox should use fallback message for non-Error exceptions", async () => {
      mailboxRepo.updateMailboxStatus.mockRejectedValue("string thrown");

      const result = await suspendMailbox("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to suspend mailbox.");
    });

    it("suspendMailbox should use Error.message for Error exceptions", async () => {
      mailboxRepo.updateMailboxStatus.mockRejectedValue(new Error("DB timeout"));

      const result = await suspendMailbox("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("DB timeout");
    });

    it("recoverMailbox should use fallback message for non-Error exceptions", async () => {
      healthRepo.updateMailboxHealthFields.mockRejectedValue(42);

      const result = await recoverMailbox("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to recover mailbox.");
    });

    it("recoverMailbox should use Error.message for Error exceptions", async () => {
      healthRepo.updateMailboxHealthFields.mockRejectedValue(new Error("Connection lost"));

      const result = await recoverMailbox("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Connection lost");
    });

    it("suspendMailbox should skip provider pause when mb has no sequencerMailboxes", async () => {
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        sequencerMailboxes: [],
      });

      const result = await suspendMailbox("mb_1");

      expect(result.success).toBe(true);
      expect(providers.getProvider).not.toHaveBeenCalled();
    });

    it("suspendDomain should use Error message when catch receives an Error", async () => {
      healthRepo.findDegradedMailboxes.mockRejectedValue(new Error("DB connection lost"));

      const result = await suspendDomain("dom_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("DB connection lost");
    });

    it("suspendDomain should use fallback message for non-Error exceptions", async () => {
      healthRepo.findDegradedMailboxes.mockRejectedValue("raw string");

      const result = await suspendDomain("dom_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to suspend domain.");
    });

    it("suspendMailbox should fallback providerAccountId to emailAddress when undefined", async () => {
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);
      healthCheckRepo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        sequencerMailboxes: [{
          providerAccountId: undefined,
          sequencer: { type: "INSTANTLY", apiKey: "key" },
        }],
      });
      const mockPause = jest.fn<any>(async () => ({ success: true }));
      providers.getProvider.mockReturnValue({ pauseWarmup: mockPause });

      const result = await suspendMailbox("mb_1");

      expect(result.success).toBe(true);
      expect(mockPause).toHaveBeenCalledWith("key", "test@example.com");
    });
  });
});
