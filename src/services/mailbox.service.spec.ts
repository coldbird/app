/**
 * Mailbox Service Tests — User Flow Step H: Purchase Emails / Mailboxes
 *
 * Breaking Point Analysis:
 * - mailbox.repository: CRUD operations + bulk status update
 * - domain.repository: findDomainById (ownership check)
 * - virtual-profile.repository: findVirtualProfileById (ownership check)
 * - sequencer.service: autoConnectMailbox (auto-connect on create)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/domain.repository");
jest.mock("@/repositories/virtual-profile.repository");
jest.mock("@/services/sequencer.service");
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
    SMTP: { smtpHost: "smtp.coldbirds.com", smtpPort: 587, imapHost: "imap.coldbirds.com", imapPort: 993 },
  },
  getMailPassword: jest.fn((_p: string, pass: string | null, appPass: string | null) => appPass ?? pass),
}));

import {
  listMailboxes,
  getMailbox,
  addMailbox,
  changeMailboxPassword,
  changeMailboxProvider,
  changeMailboxStatus,
  removeMailbox,
  bulkChangeMailboxStatus,
} from "./mailbox.service";

import { buildMailbox, buildDomain, buildVirtualProfile } from "@/test-utils";

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findAllMailboxes: jest.Mock<any>;
  findMailboxById: jest.Mock<any>;
  findMailboxByEmail: jest.Mock<any>;
  createMailbox: jest.Mock<any>;
  updateMailboxStatus: jest.Mock<any>;
  updateMailboxPassword: jest.Mock<any>;
  updateMailboxProvider: jest.Mock<any>;
  deleteMailbox: jest.Mock<any>;
  bulkUpdateMailboxStatus: jest.Mock<any>;
  findFirstMailboxProviderByDomain: jest.Mock<any>;
};

const domainRepo = require("@/repositories/domain.repository") as {
  findDomainById: jest.Mock<any>;
};

const profileRepo = require("@/repositories/virtual-profile.repository") as {
  findVirtualProfileById: jest.Mock<any>;
};

const sequencerService = require("@/services/sequencer.service") as {
  autoConnectMailbox: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("MailboxService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Mailboxes ────────────────────────────────────────────────────────

  describe("listMailboxes", () => {
    it("should return all mailboxes for user", async () => {
      const mailboxes = [buildMailbox(), buildMailbox({ emailAddress: "second@example.com" })];
      mailboxRepo.findAllMailboxes.mockResolvedValue(mailboxes);

      const result = await listMailboxes(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(mailboxRepo.findAllMailboxes).toHaveBeenCalledWith(USER_ID);
    });

    it("should return empty array when no mailboxes", async () => {
      mailboxRepo.findAllMailboxes.mockResolvedValue([]);

      const result = await listMailboxes(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  // ─── Get Mailbox ───────────────────────────────────────────────────────────

  describe("getMailbox", () => {
    it("should return mailbox by id", async () => {
      const mailbox = buildMailbox({ id: "mb_1" });
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);

      const result = await getMailbox("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(mailbox);
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await getMailbox("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });
  });

  // ─── Add Mailbox (Purchase Email) ──────────────────────────────────────────

  describe("addMailbox", () => {
    const validData = {
      emailAddress: "new@example.com",
      password: "SecurePass1",
      provider: "GSUITE" as const,
      domainId: "dom_1",
      virtualProfileId: "profile_1",
    };

    it("should create a GSUITE mailbox and auto-connect to sequencer", async () => {
      const domain = buildDomain({ id: "dom_1", customerId: "cust_1" });
      domainRepo.findDomainById.mockResolvedValue(domain);
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue(null);
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);
      mailboxRepo.createMailbox.mockResolvedValue({ id: "mb_new", ...validData });
      sequencerService.autoConnectMailbox.mockResolvedValue(undefined);

      const result = await addMailbox(USER_ID, validData);

      expect(result.success).toBe(true);
      expect(mailboxRepo.createMailbox).toHaveBeenCalledWith(
        expect.objectContaining({
          emailAddress: "new@example.com",
          provider: "GSUITE",
        }),
      );
      expect(sequencerService.autoConnectMailbox).toHaveBeenCalledWith("mb_new", "cust_1", USER_ID);
    });

    it("should create an SMTP mailbox with smtp fields", async () => {
      const smtpData = {
        ...validData,
        provider: "SMTP" as const,
        emailAddress: "smtp@example.com",
      };
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ customerId: "cust_1" }));
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue(null);
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);
      mailboxRepo.createMailbox.mockResolvedValue({ id: "mb_smtp" });
      sequencerService.autoConnectMailbox.mockResolvedValue(undefined);

      const result = await addMailbox(USER_ID, smtpData);

      expect(result.success).toBe(true);
      expect(mailboxRepo.createMailbox).toHaveBeenCalledWith(
        expect.objectContaining({
          smtpHost: "smtp.coldbirds.com",
          smtpPort: 587,
          smtpUsername: "smtp@example.com",
        }),
      );
    });

    it("should fail if domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);

      const result = await addMailbox(USER_ID, validData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain not found.");
    });

    it("should fail if virtual profile not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain());
      profileRepo.findVirtualProfileById.mockResolvedValue(null);

      const result = await addMailbox(USER_ID, validData);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Virtual profile not found.");
    });

    it("should fail if email already in use", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain());
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue(null);
      mailboxRepo.findMailboxByEmail.mockResolvedValue(buildMailbox());

      const result = await addMailbox(USER_ID, validData);

      expect(result.success).toBe(false);
      expect(result.fieldErrors?.emailAddress).toBeDefined();
    });

    it("succeeds when domain has no existing mailboxes (free provider choice)", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ id: "dom_1", customerId: "cust_1" }));
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue(null);
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);
      mailboxRepo.createMailbox.mockResolvedValue({ id: "mb_new", ...validData });
      sequencerService.autoConnectMailbox.mockResolvedValue(undefined);

      const result = await addMailbox(USER_ID, validData);

      expect(result.success).toBe(true);
    });

    it("succeeds when provider matches existing domain mailboxes", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ id: "dom_1", customerId: "cust_1" }));
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue({ provider: "GSUITE" });
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);
      mailboxRepo.createMailbox.mockResolvedValue({ id: "mb_new", ...validData });
      sequencerService.autoConnectMailbox.mockResolvedValue(undefined);

      const result = await addMailbox(USER_ID, { ...validData, provider: "GSUITE" });

      expect(result.success).toBe(true);
    });

    it("returns provider fieldError when provider mismatches existing domain mailboxes", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ id: "dom_1", customerId: "cust_1" }));
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue({ provider: "GSUITE" });

      const result = await addMailbox(USER_ID, { ...validData, provider: "MICROSOFT365" });

      expect(result.success).toBe(false);
      expect(result.fieldErrors?.provider).toBeDefined();
      expect(result.fieldErrors?.provider?.[0]).toContain("GSUITE");
      expect(mailboxRepo.createMailbox).not.toHaveBeenCalled();
    });

    it("allows any provider on a domain whose only mailboxes are soft-deleted", async () => {
      domainRepo.findDomainById.mockResolvedValue(buildDomain({ id: "dom_1", customerId: "cust_1" }));
      profileRepo.findVirtualProfileById.mockResolvedValue(buildVirtualProfile());
      // All mailboxes soft-deleted → findFirstMailboxProviderByDomain returns null
      mailboxRepo.findFirstMailboxProviderByDomain.mockResolvedValue(null);
      mailboxRepo.findMailboxByEmail.mockResolvedValue(null);
      mailboxRepo.createMailbox.mockResolvedValue({ id: "mb_new", ...validData });
      sequencerService.autoConnectMailbox.mockResolvedValue(undefined);

      const result = await addMailbox(USER_ID, { ...validData, provider: "MICROSOFT365" });

      expect(result.success).toBe(true);
    });
  });

  // ─── Change Password ───────────────────────────────────────────────────────

  describe("changeMailboxPassword", () => {
    it("should update password for PENDING mailbox", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1", status: "PENDING" }));
      mailboxRepo.updateMailboxPassword.mockResolvedValue(undefined);

      const result = await changeMailboxPassword("mb_1", USER_ID, "NewPass1");

      expect(result.success).toBe(true);
      expect(mailboxRepo.updateMailboxPassword).toHaveBeenCalledWith("mb_1", "NewPass1");
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await changeMailboxPassword("nonexistent", USER_ID, "NewPass1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should fail if mailbox is not PENDING", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ status: "ACTIVE" }));

      const result = await changeMailboxPassword("mb_1", USER_ID, "NewPass1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("PENDING");
    });
  });

  // ─── Change Provider ───────────────────────────────────────────────────────

  describe("changeMailboxProvider", () => {
    it("should update provider and server config for PENDING mailbox", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "PENDING", emailAddress: "test@example.com", password: "pass123", appPassword: null } as never),
      );
      mailboxRepo.updateMailboxProvider.mockResolvedValue(undefined);

      const result = await changeMailboxProvider("mb_1", USER_ID, "GSUITE" as never);

      expect(result.success).toBe(true);
      expect(mailboxRepo.updateMailboxProvider).toHaveBeenCalledWith(
        "mb_1",
        "GSUITE",
        expect.objectContaining({
          smtpHost: "smtp.gmail.com",
          smtpPort: 587,
          imapHost: "imap.gmail.com",
          imapPort: 993,
          smtpUsername: "test@example.com",
          imapUsername: "test@example.com",
        }),
      );
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await changeMailboxProvider("nonexistent", USER_ID, "GSUITE" as never);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });

    it("should fail if mailbox is not PENDING", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ status: "ACTIVE" }));

      const result = await changeMailboxProvider("mb_1", USER_ID, "GSUITE" as never);

      expect(result.success).toBe(false);
      expect(result.error).toContain("PENDING");
    });
  });

  // ─── Change Status ─────────────────────────────────────────────────────────

  describe("changeMailboxStatus", () => {
    it("should update mailbox status", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      mailboxRepo.updateMailboxStatus.mockResolvedValue(undefined);

      const result = await changeMailboxStatus("mb_1", USER_ID, "ACTIVE" as never);

      expect(result.success).toBe(true);
      expect(mailboxRepo.updateMailboxStatus).toHaveBeenCalledWith("mb_1", "ACTIVE");
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await changeMailboxStatus("nonexistent", USER_ID, "ACTIVE" as never);

      expect(result.success).toBe(false);
    });
  });

  // ─── Remove Mailbox ────────────────────────────────────────────────────────

  describe("removeMailbox", () => {
    it("should soft-delete existing mailbox", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      mailboxRepo.deleteMailbox.mockResolvedValue(undefined);

      const result = await removeMailbox("mb_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mailboxRepo.deleteMailbox).toHaveBeenCalledWith("mb_1");
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await removeMailbox("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Mailbox not found.");
    });
  });

  // ─── Bulk Status Change ────────────────────────────────────────────────────

  describe("bulkChangeMailboxStatus", () => {
    it("should bulk update status for multiple mailboxes", async () => {
      mailboxRepo.bulkUpdateMailboxStatus.mockResolvedValue(undefined);

      const result = await bulkChangeMailboxStatus(
        ["mb_1", "mb_2", "mb_3"],
        USER_ID,
        "PAUSED" as never,
      );

      expect(result.success).toBe(true);
      expect(mailboxRepo.bulkUpdateMailboxStatus).toHaveBeenCalledWith(
        ["mb_1", "mb_2", "mb_3"],
        "PAUSED",
      );
    });

    it("should fail if no mailboxes selected", async () => {
      const result = await bulkChangeMailboxStatus([], USER_ID, "PAUSED" as never);

      expect(result.success).toBe(false);
      expect(result.error).toBe("No mailboxes selected.");
    });
  });
});
