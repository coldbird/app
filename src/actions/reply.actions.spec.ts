/**
 * Reply Actions Tests — Email reading, IMAP folder navigation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/imap.service");
jest.mock("@/services/imap-messages.service");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/domain.repository");
jest.mock("@/lib/resolve-mail-config");

import {
  getReplyMailboxOptions,
  getMailboxFolders,
  getEmails,
  getEmailDetail,
} from "./reply.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";
import { buildMailbox } from "@/test-utils";

const imapService = require("@/services/imap.service") as {
  listFolders: jest.Mock<any>;
  fetchEmails: jest.Mock<any>;
};

const imapMessages = require("@/services/imap-messages.service") as {
  fetchEmailByUid: jest.Mock<any>;
  resolveUidByMessageId: jest.Mock<any>;
  markAsRead: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
  findMailboxOptions: jest.Mock<any>;
};

const domainRepo = require("@/repositories/domain.repository") as {
  findUserDomainNames: jest.Mock<any>;
};

const resolveMailConfig = require("@/lib/resolve-mail-config") as {
  resolveImapConfig: jest.Mock<any>;
};

describe("ReplyActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
    resolveMailConfig.resolveImapConfig.mockReturnValue({
      host: "imap.gmail.com",
      port: 993,
      auth: { user: "test@example.com", pass: "pass" },
    });
  });

  describe("getReplyMailboxOptions", () => {
    it("should return mailbox options for reply view", async () => {
      mailboxRepo.findMailboxOptions.mockResolvedValue([
        { id: "mb_1", emailAddress: "a@example.com" },
      ]);

      const result = await getReplyMailboxOptions();

      expect(result.success).toBe(true);
    });

    it("should fail when unauthenticated", async () => {
      mockNoSession();

      const result = await getReplyMailboxOptions();

      expect(result.success).toBe(false);
    });
  });

  describe("getMailboxFolders", () => {
    it("should return IMAP folders", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      imapService.listFolders.mockResolvedValue([
        { name: "INBOX", messages: 100, unseen: 5 },
        { name: "Sent", messages: 50, unseen: 0 },
      ]);

      const result = await getMailboxFolders("mb_1");

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });
  });

  describe("getEmails", () => {
    it("should fetch emails with pagination", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      domainRepo.findUserDomainNames.mockResolvedValue(["example.com"]);
      imapService.fetchEmails.mockResolvedValue({
        emails: [
          { uid: 1, from: { address: "from@test.com" }, subject: "Test" },
        ],
        total: 100,
      });

      const result = await getEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        page: 1,
        pageSize: 25,
      });

      expect(result.success).toBe(true);
    });

    it("should use total when filteredTotal is null/undefined (filteredTotal ?? total branch)", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      domainRepo.findUserDomainNames.mockResolvedValue(["example.com"]);
      imapService.fetchEmails.mockResolvedValue({
        emails: [],
        total: 50,
        filteredTotal: undefined, // null/undefined → ?? picks total
      });

      const result = await getEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        page: 1,
        pageSize: 25,
      });

      expect(result.success).toBe(true);
      expect(result.data?.totalPages).toBe(2); // ceil(50/25)
    });

    it("should use filteredTotal when it has a value (filteredTotal ?? total truthy branch)", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      domainRepo.findUserDomainNames.mockResolvedValue(["example.com"]);
      imapService.fetchEmails.mockResolvedValue({
        emails: [],
        total: 100,
        filteredTotal: 10, // defined → ?? picks filteredTotal
      });

      const result = await getEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        page: 1,
        pageSize: 25,
      });

      expect(result.success).toBe(true);
      expect(result.data?.totalPages).toBe(1); // ceil(10/25)
    });
  });

  describe("getEmailDetail", () => {
    it("should fetch email detail by uid", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      imapMessages.resolveUidByMessageId.mockResolvedValue(1);
      imapMessages.fetchEmailByUid.mockResolvedValue({
        uid: 1,
        from: { address: "from@test.com" },
        subject: "Test",
        htmlBody: "<p>Hello</p>",
      });

      const result = await getEmailDetail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(true);
    });

    it("should skip resolveUidByMessageId when uid is provided directly", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      imapMessages.fetchEmailByUid.mockResolvedValue({
        uid: 42,
        from: { address: "sender@example.com" },
        subject: "Direct UID test",
        htmlBody: "<p>Hi</p>",
      });

      const result = await getEmailDetail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<CAK9PDN2+special@mail.gmail.com>",
        uid: 42,
      });

      expect(result.success).toBe(true);
      expect(imapMessages.resolveUidByMessageId).not.toHaveBeenCalled();
      expect(imapMessages.fetchEmailByUid).toHaveBeenCalledWith(
        expect.anything(),
        "INBOX",
        42,
      );
    });

    it("should return error when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      const result = await getEmailDetail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "msg_1",
      });
      expect(result.success).toBe(false);
    });

    it("should return Email not found when uid is null", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      imapMessages.resolveUidByMessageId.mockResolvedValue(null);
      const result = await getEmailDetail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "msg_1",
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Email not found.");
    });

    it("should return Email not found when email is null", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      imapMessages.resolveUidByMessageId.mockResolvedValue(42);
      imapMessages.fetchEmailByUid.mockResolvedValue(null);
      const result = await getEmailDetail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "msg_1",
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Email not found.");
    });

    it("should succeed even when markAsRead throws", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      imapMessages.resolveUidByMessageId.mockResolvedValue(42);
      imapMessages.fetchEmailByUid.mockResolvedValue({ subject: "hi" });
      imapMessages.markAsRead.mockRejectedValue(new Error("fail"));
      const result = await getEmailDetail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "msg_1",
      });
      expect(result.success).toBe(true);
    });
  });

  // ─── Null-check guards ──────────────────────────────────────────────────

  describe("getMailboxFolders null guards", () => {
    it("should return error when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      const result = await getMailboxFolders("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/not found|IMAP/i);
    });

    it("should return error when imapConfig is null", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      resolveMailConfig.resolveImapConfig.mockReturnValue(null);
      const result = await getMailboxFolders("mb_1");
      expect(result.success).toBe(false);
    });
  });

  describe("getEmails null guards", () => {
    it("should return error when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      const result = await getEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        page: 1,
        pageSize: 20,
      });
      expect(result.success).toBe(false);
    });
  });
});
