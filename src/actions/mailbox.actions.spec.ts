/**
 * Mailbox Actions Tests — CRUD + connection verification + bulk operations
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/mailbox.service");
jest.mock("@/services/mail-verify.service");
jest.mock("@/repositories/mailbox.repository");

import {
  listMailboxesAction,
  getMailboxAction,
  createMailboxAction,
  updateMailboxPasswordAction,
  updateMailboxProviderAction,
  updateMailboxStatusAction,
  deleteMailboxAction,
  bulkUpdateMailboxStatusAction,
  checkEmailExistsAction,
  checkMailboxUsernameAction,
  verifyMailboxConnectionAction,
} from "./mailbox.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";
import { buildMailbox } from "@/test-utils";

const mailboxService = require("@/services/mailbox.service") as {
  listMailboxes: jest.Mock<any>;
  getMailbox: jest.Mock<any>;
  addMailbox: jest.Mock<any>;
  changeMailboxPassword: jest.Mock<any>;
  changeMailboxProvider: jest.Mock<any>;
  changeMailboxStatus: jest.Mock<any>;
  removeMailbox: jest.Mock<any>;
  bulkChangeMailboxStatus: jest.Mock<any>;
};

const mailVerify = require("@/services/mail-verify.service") as {
  verifyMailboxCredentials: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxByEmail: jest.Mock<any>;
  findMailboxById: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("MailboxActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("listMailboxesAction", () => {
    it("should list mailboxes when authenticated", async () => {
      mailboxService.listMailboxes.mockResolvedValue({
        success: true,
        data: [buildMailbox()],
      });

      const result = await listMailboxesAction();

      expect(result.success).toBe(true);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await listMailboxesAction();

      expect(result.success).toBe(false);
    });
  });

  describe("getMailboxAction", () => {
    it("should get mailbox by id", async () => {
      mailboxService.getMailbox.mockResolvedValue({
        success: true,
        data: buildMailbox({ id: "mb_1" }),
      });

      const result = await getMailboxAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("createMailboxAction", () => {
    it("should create mailbox with valid GSUITE data", async () => {
      mailboxService.addMailbox.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("domainId", "dom_1");
      formData.set("virtualProfileId", "vp_1");
      formData.set("emailAddress", "john@example.com");
      formData.set("password", "StrongPass123!");
      formData.set("provider", "GSUITE");

      const result = await createMailboxAction(INIT, formData);

      expect(result.success).toBe(true);
    });
  });

  describe("updateMailboxPasswordAction", () => {
    it("should update mailbox password", async () => {
      mailboxService.changeMailboxPassword.mockResolvedValue({ success: true });

      const result = await updateMailboxPasswordAction("mb_1", "NewPass123!");

      expect(result.success).toBe(true);
    });
  });

  describe("updateMailboxProviderAction", () => {
    it("should update mailbox provider", async () => {
      mailboxService.changeMailboxProvider.mockResolvedValue({ success: true });

      const result = await updateMailboxProviderAction("mb_1", "GSUITE");

      expect(result.success).toBe(true);
    });

    it("should return validation error for invalid provider", async () => {
      const result = await updateMailboxProviderAction("mb_1", "INVALID");

      expect(result.success).toBe(false);
    });
  });

  describe("updateMailboxStatusAction", () => {
    it("should update mailbox status", async () => {
      mailboxService.changeMailboxStatus.mockResolvedValue({ success: true });

      const result = await updateMailboxStatusAction("mb_1", "ACTIVE");

      expect(result.success).toBe(true);
    });
  });

  describe("deleteMailboxAction", () => {
    it("should soft-delete mailbox", async () => {
      mailboxService.removeMailbox.mockResolvedValue({ success: true });

      const result = await deleteMailboxAction("mb_1");

      expect(result.success).toBe(true);
    });
  });

  describe("bulkUpdateMailboxStatusAction", () => {
    it("should bulk update mailbox statuses", async () => {
      mailboxService.bulkChangeMailboxStatus.mockResolvedValue({
        success: true,
        data: { updated: 3, failed: 0 },
      });

      const result = await bulkUpdateMailboxStatusAction(
        ["mb_1", "mb_2", "mb_3"],
        "ACTIVE",
      );

      expect(result.success).toBe(true);
    });

    it("should return error for empty ids", async () => {
      const result = await bulkUpdateMailboxStatusAction([], "ACTIVE");
      expect(result.success).toBe(false);
      expect(result.error).toBe("No mailboxes selected.");
    });

    it("should return error for invalid status", async () => {
      const result = await bulkUpdateMailboxStatusAction(["mb_1"], "BOGUS");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Invalid mailbox status.");
    });
  });

  describe("checkEmailExistsAction", () => {
    it("should return exists=true for existing email", async () => {
      mailboxRepo.findMailboxByEmail.mockResolvedValue(buildMailbox());

      const result = await checkEmailExistsAction("existing@example.com");

      expect(result.success).toBe(true);
      expect(result.data?.exists).toBe(true);
    });

    it("should return exists=false for new email", async () => {
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);

      const result = await checkEmailExistsAction("new@example.com");

      expect(result.success).toBe(true);
      expect(result.data?.exists).toBe(false);
    });
  });

  describe("checkMailboxUsernameAction", () => {
    it("should return exists:false for empty username", async () => {
      const result = await checkMailboxUsernameAction("", "example.com");
      expect(result.data?.exists).toBe(false);
    });

    it("should return exists:false for empty domain", async () => {
      const result = await checkMailboxUsernameAction("user", "");
      expect(result.data?.exists).toBe(false);
    });

    it("should return exists:true when mailbox found", async () => {
      mailboxRepo.findMailboxByEmail.mockResolvedValue({ id: "mb_1" });
      const result = await checkMailboxUsernameAction("user", "example.com");
      expect(result.data?.exists).toBe(true);
    });

    it("should return exists:false when mailbox not found", async () => {
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);
      const result = await checkMailboxUsernameAction("user", "example.com");
      expect(result.data?.exists).toBe(false);
    });
  });

  describe("verifyMailboxConnectionAction", () => {
    it("should verify mailbox credentials", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", provider: "GSUITE" }),
      );
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: {
          imap: { success: true },
          smtp: { success: true },
        },
      });

      const result = await verifyMailboxConnectionAction("mb_1");

      expect(result.success).toBe(true);
    });

    it("should return error when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await verifyMailboxConnectionAction("mb_nonexistent");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should pass imapPassword for COLD_INFRA mailboxes", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue({
        ...buildMailbox({ id: "mb_cold", provider: "COLD_INFRA" }),
        appPassword: null,
        imapPassword: "stalwart-secret",
      });
      mailVerify.verifyMailboxCredentials.mockResolvedValue({
        success: true,
        data: { imap: { success: true }, smtp: { success: true } },
      });

      await verifyMailboxConnectionAction("mb_cold");

      expect(mailVerify.verifyMailboxCredentials).toHaveBeenCalledWith(
        "COLD_INFRA",
        "mailbox@example.com",
        "secure-password-123",
        null,
        undefined,
        "stalwart-secret",
      );
    });
  });
});
