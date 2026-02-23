/**
 * Deep Action Tests — covers untested methods/branches across all action files.
 *
 * Targets:
 * - domain-onboarding: onboardingFinalizeAction (all branches)
 * - warmup-strategy: updateWarmupStrategyAction (full form data, validation fails, unauthenticated)
 * - sequencer: updateSequencerAction, getMailboxProviderAccountAction,
 *   getMailboxWarmupAnalyticsAction, retryMailboxOnProviderAction, error/unauth paths
 * - virtual-profile: updateVirtualProfileAction (all fields), error propagation
 * - reply-mail: edge cases (empty search, mailbox not found, uid not found,
 *   smtp not configured, raw fetch fails, unauthenticated paths)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

/* ═══════════════════════════════════════════════════════════════════════════
   Mocks — centrally declared  BEFORE  imports
   ═══════════════════════════════════════════════════════════════════════════ */

jest.mock("@/lib/auth");

/* ── domain-onboarding mocks ──────────────────────────────────────────── */

const mockFindDomainById = jest.fn<any>();
const mockFindDomainByName = jest.fn<any>();
const mockCreateDomain = jest.fn<any>();
const mockUpdateDomain = jest.fn<any>();
jest.mock("@/repositories/domain.repository", () => ({
  findDomainById: mockFindDomainById,
  findDomainByName: mockFindDomainByName,
  createDomain: mockCreateDomain,
  updateDomain: mockUpdateDomain,
}));

const mockFindCustomerById = jest.fn<any>();
jest.mock("@/repositories/customer.repository", () => ({
  findCustomerById: mockFindCustomerById,
}));

const mockAddZone = jest.fn<any>();
const mockDeleteZone = jest.fn<any>();
const mockCheckNs = jest.fn<any>();
const mockAddSpf = jest.fn<any>();
const mockAddDmarc = jest.fn<any>();
const mockSetupRedirect = jest.fn<any>();
const mockLookupExistingZone = jest.fn<any>();
const mockCheckDomainDnsRecords = jest.fn<any>();
jest.mock("@/services/cloudflare.service", () => ({
  addZoneToCloudflare: mockAddZone,
  deleteZoneFromCloudflare: mockDeleteZone,
  checkNameserversUpdated: mockCheckNs,
  addSpfRecord: mockAddSpf,
  addDmarcRecord: mockAddDmarc,
  setupDomainRedirect: mockSetupRedirect,
  lookupExistingZone: mockLookupExistingZone,
  checkDomainDnsRecords: mockCheckDomainDnsRecords,
}));

const mockValidateDomainExists = jest.fn<any>();
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: mockValidateDomainExists,
}));

const mockAutoUpdateNs = jest.fn<any>();
jest.mock("@/services/domain-provider.service", () => ({
  autoUpdateNameservers: mockAutoUpdateNs,
}));

/* ── warmup-strategy mocks ────────────────────────────────────────────── */

jest.mock("@/services/warmup-strategy.service");

/* ── sequencer mocks ──────────────────────────────────────────────────── */

jest.mock("@/services/sequencer.service");
jest.mock("@/services/warmup-overrides.service");

/* ── virtual-profile mocks ────────────────────────────────────────────── */

jest.mock("@/services/virtual-profile.service");

/* ── reply-mail mocks ─────────────────────────────────────────────────── */

jest.mock("@/services/imap-messages.service");
jest.mock("@/services/imap.service");
jest.mock("@/services/reply-send.service");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/lib/resolve-mail-config");

/* ═══════════════════════════════════════════════════════════════════════════
   Imports — AFTER mocks
   ═══════════════════════════════════════════════════════════════════════════ */

import { onboardingFinalizeAction } from "./domain-onboarding.actions";
import { updateWarmupStrategyAction } from "./warmup-strategy.actions";
import {
  updateSequencerAction,
  getMailboxProviderAccountAction,
  getMailboxWarmupAnalyticsAction,
  retryMailboxOnProviderAction,
} from "./sequencer.actions";
import { updateVirtualProfileAction } from "./virtual-profile.actions";
import {
  searchMailboxEmails,
  sendEmail,
  toggleEmailRead,
  deleteMailboxEmail,
  getRawEmailSource,
} from "./reply-mail.actions";

import {
  mockSession,
  mockNoSession,
} from "@/test-utils/action-helpers";
import { buildMailbox } from "@/test-utils";

/* ── Service / repo handles ───────────────────────────────────────────── */

const strategyService = require("@/services/warmup-strategy.service") as {
  editWarmupStrategy: jest.Mock<any>;
};

const sequencerService = require("@/services/sequencer.service") as {
  editSequencer: jest.Mock<any>;
  getMailboxProviderAccount: jest.Mock<any>;
  getMailboxWarmupAnalytics: jest.Mock<any>;
  retryMailboxOnProvider: jest.Mock<any>;
};

const profileService = require("@/services/virtual-profile.service") as {
  editVirtualProfile: jest.Mock<any>;
};

const imapMessages = require("@/services/imap-messages.service") as {
  searchEmails: jest.Mock<any>;
  resolveUidByMessageId: jest.Mock<any>;
  fetchRawEmail: jest.Mock<any>;
  markAsRead: jest.Mock<any>;
  markAsUnread: jest.Mock<any>;
  deleteEmail: jest.Mock<any>;
};

const imapService = require("@/services/imap.service") as {
  fetchEmails: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
};

const resolveMailConfig = require("@/lib/resolve-mail-config") as {
  resolveImapConfig: jest.Mock<any>;
  resolveSmtpConfig: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

/* ═══════════════════════════════════════════════════════════════════════════
   Setup
   ═══════════════════════════════════════════════════════════════════════════ */

beforeEach(() => {
  jest.clearAllMocks();
  mockSession("user_1");
});

/* ═══════════════════════════════════════════════════════════════════════════
   1️⃣  DOMAIN-ONBOARDING — onboardingFinalizeAction
   ═══════════════════════════════════════════════════════════════════════════ */

describe("onboardingFinalizeAction (deep)", () => {
  beforeEach(() => {
    // Sensible defaults for a happy-path finalization
    mockFindDomainById.mockResolvedValue({
      id: "dom-1",
      customerId: "cust-1",
      cloudflareZoneId: null,
    });
    mockFindCustomerById.mockResolvedValue({
      id: "cust-1",
      primaryDomain: "primary.com",
    });
    mockAddZone.mockResolvedValue({
      success: true,
      data: { zoneId: "zone-new", nameservers: ["ns1.cf.com"] },
    });
    mockAddSpf.mockResolvedValue({ success: true });
    mockAddDmarc.mockResolvedValue({ success: true });
    mockSetupRedirect.mockResolvedValue({ success: true });
    mockUpdateDomain.mockResolvedValue({ id: "dom-1" });
  });

  it("should finalize new domain: addZone → SPF → DMARC → redirect → save", async () => {
    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockAddZone).toHaveBeenCalledWith("example.com");
    expect(mockAddSpf).toHaveBeenCalledWith("zone-new", "example.com");
    expect(mockAddDmarc).toHaveBeenCalledWith("zone-new", "example.com");
    expect(mockSetupRedirect).toHaveBeenCalledWith("zone-new", "example.com", "primary.com");
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", expect.objectContaining({
      cloudflareZoneId: "zone-new",
      nameserverStatus: "ACTIVE",
      dnsStatus: "VERIFIED",
      spfConfigured: true,
      dmarcConfigured: true,
    }));
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toContain("authenticated");
  });

  it("should fail when domain not found", async () => {
    mockFindDomainById.mockResolvedValue(null);

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain not found.");
  });

  it("should fail when customer not found", async () => {
    mockFindCustomerById.mockResolvedValue(null);

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Customer not found.");
  });

  it("should use existing cloudflareZoneId when present (fast-path)", async () => {
    mockFindDomainById.mockResolvedValue({
      id: "dom-1",
      customerId: "cust-1",
      cloudflareZoneId: "zone-existing",
    });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    // Should NOT call addZone — reuse existing zone
    expect(mockAddZone).not.toHaveBeenCalled();
    expect(mockAddSpf).toHaveBeenCalledWith("zone-existing", "example.com");
    expect(mockAddDmarc).toHaveBeenCalledWith("zone-existing", "example.com");
  });

  it("should set FAILED status when addZone fails", async () => {
    mockAddZone.mockResolvedValue({ success: false, error: "CF down" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(result.error).toBe("CF down");
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", { nameserverStatus: "FAILED" });
  });

  it("should continue when SPF fails (non-fatal) and store false", async () => {
    mockAddSpf.mockResolvedValue({ success: false, error: "SPF conflict" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", expect.objectContaining({
      spfConfigured: false,
      dmarcConfigured: true,
    }));
  });

  it("should continue when DMARC fails (non-fatal) and store false", async () => {
    mockAddDmarc.mockResolvedValue({ success: false, error: "DMARC conflict" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", expect.objectContaining({
      spfConfigured: true,
      dmarcConfigured: false,
    }));
  });

  it("should skip redirect when customer has no primaryDomain", async () => {
    mockFindCustomerById.mockResolvedValue({
      id: "cust-1",
      primaryDomain: null,
    });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
    expect(mockSetupRedirect).not.toHaveBeenCalled();
  });

  it("should continue when redirect fails (non-fatal)", async () => {
    mockSetupRedirect.mockResolvedValue({ success: false, error: "Redirect fail" });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(true);
  });

  it("should handle addZone returning no data", async () => {
    mockAddZone.mockResolvedValue({ success: true, data: null });

    const result = await onboardingFinalizeAction("dom-1", "example.com");

    expect(result.success).toBe(false);
    expect(mockUpdateDomain).toHaveBeenCalledWith("dom-1", { nameserverStatus: "FAILED" });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   2️⃣  WARMUP-STRATEGY — updateWarmupStrategyAction
   ═══════════════════════════════════════════════════════════════════════════ */

describe("updateWarmupStrategyAction (deep)", () => {
  it("should update strategy with full form data", async () => {
    strategyService.editWarmupStrategy.mockResolvedValue({ success: true });

    const formData = new FormData();
    formData.set("id", "ws_1");
    formData.set("name", "Updated Strategy");
    formData.set("isDefault", "true");
    formData.set("customerId", "cust_1");
    formData.set("dailyWarmupLimit", "60");
    formData.set("incrementPerDay", "4");
    formData.set("disableSlowRamp", "true");
    formData.set("weekdaysOnly", "false");
    formData.set("readEmulation", "true");
    formData.set("warmCustomTrackingDomain", "false");
    formData.set("openRate", "65");
    formData.set("replyRate", "25");
    formData.set("spamProtection", "50");
    formData.set("markImportant", "1");
    formData.set("tagIds", '["tag_1","tag_2"]');

    const result = await updateWarmupStrategyAction(INIT, formData);

    expect(result.success).toBe(true);
    expect(strategyService.editWarmupStrategy).toHaveBeenCalledWith(
      "ws_1",
      "user_1",
      expect.objectContaining({
        name: "Updated Strategy",
        isDefault: true,
        dailyWarmupLimit: 60,
        incrementPerDay: 4,
        disableSlowRamp: true,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 65,
        replyRate: 25,
        spamProtection: 50,
        markImportant: 1,
        tagIds: ["tag_1", "tag_2"],
      }),
    );
  });

  it("should update strategy with minimal fields (only id)", async () => {
    strategyService.editWarmupStrategy.mockResolvedValue({ success: true });

    const formData = new FormData();
    formData.set("id", "ws_1");

    const result = await updateWarmupStrategyAction(INIT, formData);

    expect(result.success).toBe(true);
  });

  it("should fail when id is missing (validation)", async () => {
    const formData = new FormData();
    formData.set("name", "No ID strategy");

    const result = await updateWarmupStrategyAction(INIT, formData);

    expect(result.success).toBe(false);
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const formData = new FormData();
    formData.set("id", "ws_1");

    const result = await updateWarmupStrategyAction(INIT, formData);

    expect(result.success).toBe(false);
    expect(result.error).toContain("authenticated");
  });

  it("should propagate service error", async () => {
    strategyService.editWarmupStrategy.mockResolvedValue({
      success: false,
      error: "Strategy not found.",
    });

    const formData = new FormData();
    formData.set("id", "ws_1");

    const result = await updateWarmupStrategyAction(INIT, formData);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Strategy not found.");
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   3️⃣  SEQUENCER — untested action methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("SequencerActions (deep)", () => {
  describe("updateSequencerAction", () => {
    it("should update sequencer with all fields", async () => {
      sequencerService.editSequencer.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "seq_1");
      formData.set("name", "Updated Name");
      formData.set("apiKey", "new-key-12345");
      formData.set("isGlobal", "false");
      formData.set("customerId", "cust_1");
      formData.set("defaultDomain", "example.com");

      const result = await updateSequencerAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(sequencerService.editSequencer).toHaveBeenCalledWith(
        "seq_1",
        "user_1",
        expect.objectContaining({
          name: "Updated Name",
          apiKey: "new-key-12345",
          isGlobal: false,
          customerId: "cust_1",
          defaultDomain: "example.com",
        }),
      );
    });

    it("should update with only id", async () => {
      sequencerService.editSequencer.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "seq_1");

      const result = await updateSequencerAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail when id is missing", async () => {
      const formData = new FormData();
      formData.set("name", "No ID");

      const result = await updateSequencerAction(INIT, formData);

      expect(result.success).toBe(false);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const formData = new FormData();
      formData.set("id", "seq_1");

      const result = await updateSequencerAction(INIT, formData);

      expect(result.success).toBe(false);
      expect(result.error).toContain("authenticated");
    });
  });

  describe("getMailboxProviderAccountAction", () => {
    it("should return provider account info", async () => {
      sequencerService.getMailboxProviderAccount.mockResolvedValue({
        success: true,
        data: { accountId: "acc_1", status: "active", warmupEnabled: true },
      });

      const result = await getMailboxProviderAccountAction("mb_1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ accountId: "acc_1", status: "active", warmupEnabled: true });
      expect(sequencerService.getMailboxProviderAccount).toHaveBeenCalledWith("mb_1", "user_1");
    });

    it("should propagate service error", async () => {
      sequencerService.getMailboxProviderAccount.mockResolvedValue({
        success: false,
        error: "Provider unreachable.",
      });

      const result = await getMailboxProviderAccountAction("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toBe("Provider unreachable.");
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getMailboxProviderAccountAction("mb_1");

      expect(result.success).toBe(false);
    });
  });

  describe("getMailboxWarmupAnalyticsAction", () => {
    it("should return warmup analytics", async () => {
      const analytics = [
        { date: "2024-01-01", sent: 20, received: 18, landed: 16 },
      ];
      sequencerService.getMailboxWarmupAnalytics.mockResolvedValue({
        success: true,
        data: analytics,
      });

      const result = await getMailboxWarmupAnalyticsAction("mb_1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual(analytics);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await getMailboxWarmupAnalyticsAction("mb_1");

      expect(result.success).toBe(false);
    });
  });

  describe("retryMailboxOnProviderAction", () => {
    it("should retry mailbox on provider", async () => {
      sequencerService.retryMailboxOnProvider.mockResolvedValue({ success: true });

      const result = await retryMailboxOnProviderAction("mb_1");

      expect(result.success).toBe(true);
      expect(sequencerService.retryMailboxOnProvider).toHaveBeenCalledWith("mb_1", "user_1");
    });

    it("should propagate service error", async () => {
      sequencerService.retryMailboxOnProvider.mockResolvedValue({
        success: false,
        error: "Provider rejected retry.",
      });

      const result = await retryMailboxOnProviderAction("mb_1");

      expect(result.success).toBe(false);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await retryMailboxOnProviderAction("mb_1");

      expect(result.success).toBe(false);
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   4️⃣  VIRTUAL-PROFILE — updateVirtualProfileAction
   ═══════════════════════════════════════════════════════════════════════════ */

describe("updateVirtualProfileAction (deep)", () => {
  it("should update profile with all optional fields", async () => {
    profileService.editVirtualProfile.mockResolvedValue({ success: true });

    const formData = new FormData();
    formData.set("id", "vp_1");
    formData.set("firstName", "Jane");
    formData.set("lastName", "Doe");
    formData.set("photoUrl", "https://example.com/photo.jpg");
    formData.set("gender", "FEMALE");
    formData.set("age", "32");

    const result = await updateVirtualProfileAction(INIT, formData);

    expect(result.success).toBe(true);
    expect(profileService.editVirtualProfile).toHaveBeenCalledWith(
      "vp_1",
      "user_1",
      expect.objectContaining({
        firstName: "Jane",
        lastName: "Doe",
        photoUrl: "https://example.com/photo.jpg",
        gender: "FEMALE",
        age: 32,
      }),
    );
  });

  it("should update profile with only required fields", async () => {
    profileService.editVirtualProfile.mockResolvedValue({ success: true });

    const formData = new FormData();
    formData.set("id", "vp_1");
    formData.set("firstName", "John");
    formData.set("lastName", "Smith");

    const result = await updateVirtualProfileAction(INIT, formData);

    expect(result.success).toBe(true);
  });

  it("should fail when id is missing", async () => {
    const formData = new FormData();
    formData.set("firstName", "No");
    formData.set("lastName", "Id");

    const result = await updateVirtualProfileAction(INIT, formData);

    expect(result.success).toBe(false);
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const formData = new FormData();
    formData.set("id", "vp_1");
    formData.set("firstName", "Jane");
    formData.set("lastName", "Doe");

    const result = await updateVirtualProfileAction(INIT, formData);

    expect(result.success).toBe(false);
    expect(result.error).toContain("authenticated");
  });

  it("should propagate service error", async () => {
    profileService.editVirtualProfile.mockResolvedValue({
      success: false,
      error: "Profile not found.",
    });

    const formData = new FormData();
    formData.set("id", "vp_1");
    formData.set("firstName", "Jane");
    formData.set("lastName", "Doe");

    const result = await updateVirtualProfileAction(INIT, formData);

    expect(result.success).toBe(false);
    expect(result.error).toBe("Profile not found.");
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   5️⃣  REPLY-MAIL — Edge cases & error paths
   ═══════════════════════════════════════════════════════════════════════════ */

describe("ReplyMailActions (deep)", () => {
  beforeEach(() => {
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

  describe("searchMailboxEmails — edge cases", () => {
    it("should return empty when search finds no UIDs", async () => {
      imapMessages.searchEmails.mockResolvedValue([]);

      const result = await searchMailboxEmails({
        mailboxId: "mb_1",
        folder: "INBOX",
        query: "nonexistent",
      });

      expect(result.success).toBe(true);
      expect(result.data).toEqual([]);
      // Should NOT call fetchEmails when no UIDs found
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

  describe("sendEmail — edge cases", () => {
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

  describe("toggleEmailRead — edge case: email not found", () => {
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

  describe("deleteMailboxEmail — edge cases", () => {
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

  describe("getRawEmailSource — edge cases", () => {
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
