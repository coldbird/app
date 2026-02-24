/**
 * Reply Mail Actions Tests — Compose, search, toggle read, delete
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/imap-messages.service");
jest.mock("@/services/imap.service");
jest.mock("@/services/reply-send.service");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/lib/resolve-mail-config");

import {
  searchMailboxEmails,
  sendEmail,
  toggleEmailRead,
  deleteMailboxEmail,
  getRawEmailSource,
} from "./reply-mail.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";
import { buildMailbox } from "@/test-utils";

const imapMessages = require("@/services/imap-messages.service") as {
  searchEmails: jest.Mock<any>;
  resolveUidByMessageId: jest.Mock<any>;
  markAsRead: jest.Mock<any>;
  markAsUnread: jest.Mock<any>;
  deleteEmail: jest.Mock<any>;
  fetchRawEmail: jest.Mock<any>;
};

const imapService = require("@/services/imap.service") as {
  fetchEmails: jest.Mock<any>;
};

const replySend = require("@/services/reply-send.service") as {
  sendReplyEmail: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
};

const resolveMailConfig = require("@/lib/resolve-mail-config") as {
  resolveImapConfig: jest.Mock<any>;
  resolveSmtpConfig: jest.Mock<any>;
};

describe("ReplyMailActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
    mailboxRepo.findMailboxById.mockResolvedValue(
      buildMailbox({ id: "mb_1", provider: "GSUITE" }),
    );
    resolveMailConfig.resolveImapConfig.mockReturnValue({
      host: "imap.gmail.com",
      port: 993,
      auth: { user: "test@example.com", pass: "pass" },
    });
    resolveMailConfig.resolveSmtpConfig.mockReturnValue({
      host: "smtp.gmail.com",
      port: 587,
      auth: { user: "test@example.com", pass: "pass" },
    });
  });

  describe("searchMailboxEmails", () => {
    it("should search emails by query", async () => {
      imapMessages.searchEmails.mockResolvedValue([1]);
      imapService.fetchEmails.mockResolvedValue({
        emails: [{ uid: 1, subject: "Matching email" }],
        total: 1,
      });

      const result = await searchMailboxEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        query: "test",
      });

      expect(result.success).toBe(true);
    });

    it("should return empty when search finds no UIDs", async () => {
      imapMessages.searchEmails.mockResolvedValue([]);

      const result = await searchMailboxEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        query: "nonexistent",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
      expect(imapService.fetchEmails).not.toHaveBeenCalled();
    });

    it("should fail when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      resolveMailConfig.resolveImapConfig.mockReturnValue(null);

      const result = await searchMailboxEmails({
        mailboxId: "mb_missing",
        folder: "INBOX",
        query: "test",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail when IMAP not configured", async () => {
      resolveMailConfig.resolveImapConfig.mockReturnValue(null);

      const result = await searchMailboxEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        query: "test",
      });

      expect(result.success).toBe(false);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await searchMailboxEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        query: "test",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("authenticated");
    });
  });

  describe("sendEmail", () => {
    it("should send reply via SMTP", async () => {
      replySend.sendReplyEmail.mockResolvedValue({ success: true });

      const result = await sendEmail({
        mailboxId: "mb_1",
        to: "recipient@example.com",
        subject: "Re: Hello",
        htmlBody: "<p>Reply body</p>",
      });

      expect(result.success).toBe(true);
    });

    it("should handle SMTP send failure", async () => {
      replySend.sendReplyEmail.mockResolvedValue({
        success: false,
        error: "SMTP connection refused",
      });

      const result = await sendEmail({
        mailboxId: "mb_1",
        to: "recipient@example.com",
        subject: "Test",
        htmlBody: "<p>Body</p>",
      });

      expect(result.success).toBe(false);
    });

    it("should use fallback error when SMTP fails without error message (error ?? fallback)", async () => {
      replySend.sendReplyEmail.mockResolvedValue({
        success: false, // no error property
      });

      const result = await sendEmail({
        mailboxId: "mb_1",
        to: "recipient@example.com",
        subject: "Test",
        htmlBody: "<p>Body</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to send email.");
    });

    it("should fail when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await sendEmail({
        mailboxId: "mb_missing",
        to: "a@b.com",
        subject: "Hi",
        htmlBody: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail when SMTP not configured", async () => {
      resolveMailConfig.resolveSmtpConfig.mockReturnValue(null);

      const result = await sendEmail({
        mailboxId: "mb_1",
        to: "a@b.com",
        subject: "Hi",
        htmlBody: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("SMTP");
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await sendEmail({
        mailboxId: "mb_1",
        to: "a@b.com",
        subject: "Hi",
        htmlBody: "<p>Test</p>",
      });

      expect(result.success).toBe(false);
    });
  });

  describe("toggleEmailRead", () => {
    it("should mark email as read", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(1);
      imapMessages.markAsRead.mockResolvedValue(undefined);

      const result = await toggleEmailRead({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
        markRead: true,
      });

      expect(result.success).toBe(true);
    });

    it("should return error when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      const result = await toggleEmailRead({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "msg_1",
        markRead: true,
      });
      expect(result.success).toBe(false);
    });

    it("should mark email as unread", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(1);
      imapMessages.markAsUnread.mockResolvedValue(undefined);

      const result = await toggleEmailRead({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
        markRead: false,
      });

      expect(result.success).toBe(true);
    });

    it("should fail when UID not resolved", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(null);

      const result = await toggleEmailRead({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<missing@example.com>",
        markRead: true,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await toggleEmailRead({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
        markRead: true,
      });

      expect(result.success).toBe(false);
    });
  });

  describe("deleteMailboxEmail", () => {
    it("should delete an email", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(1);
      imapMessages.deleteEmail.mockResolvedValue(undefined);

      const result = await deleteMailboxEmail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(true);
    });

    it("should fail when email not found", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(null);

      const result = await deleteMailboxEmail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<missing@example.com>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      resolveMailConfig.resolveImapConfig.mockReturnValue(null);

      const result = await deleteMailboxEmail({
        mailboxId: "mb_missing",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(false);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await deleteMailboxEmail({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(false);
    });
  });

  describe("getRawEmailSource", () => {
    it("should fetch raw email source", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(1);
      imapMessages.fetchRawEmail.mockResolvedValue("From: a@b.com\r\nSubject: Test\r\n\r\nBody");

      const result = await getRawEmailSource({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(true);
    });

    it("should return error when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);
      const result = await getRawEmailSource({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "msg_1",
      });
      expect(result.success).toBe(false);
    });

    it("should fail when UID not resolved", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(null);

      const result = await getRawEmailSource({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<missing@example.com>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail when raw fetch returns null", async () => {
      imapMessages.resolveUidByMessageId.mockResolvedValue(42);
      imapMessages.fetchRawEmail.mockResolvedValue(null);

      const result = await getRawEmailSource({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("raw email");
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getRawEmailSource({
        mailboxId: "mb_1",
        folder: "INBOX",
        messageId: "<test@example.com>",
      });

      expect(result.success).toBe(false);
    });
  });
});
