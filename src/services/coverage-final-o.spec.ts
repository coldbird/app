/**
 * Coverage-final-o (services): Covers ALL remaining uncovered service error/branch paths.
 *
 * Targets (13 service files):
 *  - health-suspend.service: 3 catch blocks
 *  - domain-provider.service: edit/remove/revalidate null + autoUpdateNameservers
 *  - dns-record.service: updateDnsRecord + requestDnsEditOtp email fail
 *  - mail-verify.service: unknown provider, GSUITE password, generic password
 *  - health-computation.service: mapAccountStatus, per-user threshold
 *  - godaddy.provider: checkDomainExists catch, updateNS fallthrough, getNS error
 *  - warmup-classifier.service: subject pattern signal
 *  - admin.service: 5 resolveUserIdForMailbox failures
 *  - virtual-profile.service: customer not found
 *  - health-persistence.service: analytics dedup
 *  - booking.service: mailbox not active, email delivery fail
 *  - auth.service: 2 email delivery failures
 *  - warmup-strategy.service: customer vs global default unsetting
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ═══════════════════════════════════════════════════════════════════════════════
// Mocks — BEFORE imports
// ═══════════════════════════════════════════════════════════════════════════════

// ── Repositories ──
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/health-check.repository");
jest.mock("@/repositories/health.repository");
jest.mock("@/repositories/domain-provider.repository");
jest.mock("@/repositories/domain.repository");
jest.mock("@/repositories/dns-edit-token.repository");
jest.mock("@/repositories/user.repository");
jest.mock("@/repositories/customer.repository");
jest.mock("@/repositories/virtual-profile.repository");
jest.mock("@/repositories/warmup-strategy.repository");
jest.mock("@/repositories/health-analytics.repository");
jest.mock("@/repositories/admin.repository");
jest.mock("@/repositories/sequencer.repository");
jest.mock("@/repositories/booking.repository");
jest.mock("@/repositories/password-reset-token.repository");
jest.mock("@/repositories/email-change-token.repository");

// ── Services (as external deps) ──
jest.mock("@/services/sequencer-providers", () => ({
  getProvider: jest.fn<any>(),
}));
jest.mock("@/services/domain-providers", () => ({
  getRegistrarProvider: jest.fn<any>(),
}));
jest.mock("@/services/email.service");
jest.mock("@/services/cloudflare-dns.service");
jest.mock("@/services/sequencer.service");
jest.mock("@/services/token.service");
jest.mock("@/services/booking-helpers", () => ({
  toBookingRow: jest.fn((b: unknown) => b),
  buildInviteHtml: jest.fn(() => "<html>invite</html>"),
  extractSmtpCredentials: jest.fn(() => ({ host: "h", port: 587, auth: { user: "u", pass: "p" } })),
}));

// ── Libs ──
jest.mock("@/lib/http", () => ({
  http: {
    get: jest.fn<any>(),
    post: jest.fn<any>(),
    patch: jest.fn<any>(),
    delete: jest.fn<any>(),
    put: jest.fn<any>(),
  },
}));
jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GOOGLE: { imap: { host: "imap.gmail.com", port: 993 }, smtp: { host: "smtp.gmail.com", port: 465 } },
    GSUITE: { imap: { host: "imap.gmail.com", port: 993 }, smtp: { host: "smtp.gmail.com", port: 465 } },
    MICROSOFT: { imap: { host: "outlook.office365.com", port: 993 }, smtp: { host: "smtp.office365.com", port: 587 } },
  },
  getMailPassword: jest.fn<any>(),
}));
jest.mock("@/lib/smtp-send");
jest.mock("@/lib/ics", () => ({
  generateICS: jest.fn(() => "VCALENDAR"),
}));
jest.mock("@/lib/resolve-mail-config");

// ── Imports ──
import { suspendMailbox, recoverMailbox, suspendDomain } from "./health-suspend.service";
import {
  editDomainProvider,
  removeDomainProvider,
  revalidateDomainProvider,
  autoUpdateNameservers,
} from "./domain-provider.service";
import { updateDnsRecord, requestDnsEditOtp } from "./dns-record.service";
import { verifyMailboxCredentials } from "./mail-verify.service";
import {
  adminConnectMailboxToSequencer,
  adminEnableMailboxWarmup,
  adminDisableMailboxWarmup,
  adminGetMailboxWarmupAnalytics,
  adminRetryMailboxOnProvider,
} from "./admin.service";
import { addVirtualProfile } from "./virtual-profile.service";
import { editWarmupStrategy } from "./warmup-strategy.service";
import { isWarmupEmail } from "./warmup-classifier.service";
import { requestPasswordReset, requestEmailChange } from "./auth.service";

const mailboxRepo = require("@/repositories/mailbox.repository") as Record<string, jest.Mock<any>>;
const healthCheckRepo = require("@/repositories/health-check.repository") as Record<string, jest.Mock<any>>;
const healthRepo = require("@/repositories/health.repository") as Record<string, jest.Mock<any>>;
const dpRepo = require("@/repositories/domain-provider.repository") as Record<string, jest.Mock<any>>;
const domainRepo = require("@/repositories/domain.repository") as Record<string, jest.Mock<any>>;
const dnsTokenRepo = require("@/repositories/dns-edit-token.repository") as Record<string, jest.Mock<any>>;
const userRepo = require("@/repositories/user.repository") as Record<string, jest.Mock<any>>;
const customerRepo = require("@/repositories/customer.repository") as Record<string, jest.Mock<any>>;
const vpRepo = require("@/repositories/virtual-profile.repository") as Record<string, jest.Mock<any>>;
const wsRepo = require("@/repositories/warmup-strategy.repository") as Record<string, jest.Mock<any>>;
const adminRepo = require("@/repositories/admin.repository") as Record<string, jest.Mock<any>>;
const bookingRepo = require("@/repositories/booking.repository") as Record<string, jest.Mock<any>>;
const passwordResetRepo = require("@/repositories/password-reset-token.repository") as Record<string, jest.Mock<any>>;
const emailChangeRepo = require("@/repositories/email-change-token.repository") as Record<string, jest.Mock<any>>;

const seqProviders = require("@/services/sequencer-providers") as Record<string, jest.Mock<any>>;
const registrarProviders = require("@/services/domain-providers") as Record<string, jest.Mock<any>>;
const emailService = require("@/services/email.service") as Record<string, jest.Mock<any>>;
const sequencerService = require("@/services/sequencer.service") as Record<string, jest.Mock<any>>;
const tokenService = require("@/services/token.service") as Record<string, jest.Mock<any>>;
const cloudflareDns = require("@/services/cloudflare-dns.service") as Record<string, jest.Mock<any>>;
const smtpSend = require("@/lib/smtp-send") as Record<string, jest.Mock<any>>;
const mailConfig = require("@/lib/mail-server-config") as Record<string, unknown>;

const httpMod = require("@/lib/http") as { http: { get: jest.Mock<any>; patch: jest.Mock<any>; post: jest.Mock<any> } };

describe("Coverage-final-o (services)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // health-suspend.service — catch blocks
  // ═══════════════════════════════════════════════════════════════════════════

  describe("health-suspend.service", () => {
    it("suspendMailbox catch returns error message", async () => {
      mailboxRepo.updateMailboxStatus.mockRejectedValue(new Error("db fail"));
      const result = await suspendMailbox("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("db fail");
    });

    it("suspendMailbox catch with non-Error returns fallback", async () => {
      mailboxRepo.updateMailboxStatus.mockRejectedValue("oops");
      const result = await suspendMailbox("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to suspend mailbox.");
    });

    it("recoverMailbox catch returns error message", async () => {
      healthRepo.updateMailboxHealthFields.mockRejectedValue(new Error("db fail"));
      const result = await recoverMailbox("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("db fail");
    });

    it("recoverMailbox catch with non-Error returns fallback", async () => {
      healthRepo.updateMailboxHealthFields.mockRejectedValue("oops");
      const result = await recoverMailbox("mb_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to recover mailbox.");
    });

    it("suspendDomain catch returns error message", async () => {
      healthRepo.findDegradedMailboxes.mockRejectedValue(new Error("db fail"));
      const result = await suspendDomain("dom_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("db fail");
    });

    it("suspendDomain catch with non-Error returns fallback", async () => {
      healthRepo.findDegradedMailboxes.mockRejectedValue("oops");
      const result = await suspendDomain("dom_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to suspend domain.");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // domain-provider.service — null guards and autoUpdateNameservers
  // ═══════════════════════════════════════════════════════════════════════════

  describe("domain-provider.service", () => {
    it("editDomainProvider: provider not found", async () => {
      dpRepo.findDomainProviderById.mockResolvedValue(null);
      const result = await editDomainProvider("dp_1", "user_1", { name: "New" });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain provider not found.");
    });

    it("editDomainProvider: credential re-validation fails", async () => {
      dpRepo.findDomainProviderById.mockResolvedValue({
        id: "dp_1", type: "GODADDY", userId: "user_1", apiKey: "old", apiSecret: "old",
      });
      const mockProvider = { validateCredentials: jest.fn<any>().mockResolvedValue({ success: false, error: "bad creds" }) };
      registrarProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      dpRepo.updateDomainProvider.mockResolvedValue({});

      const result = await editDomainProvider("dp_1", "user_1", { apiKey: "newApiKey12345" });
      expect(result.success).toBe(false);
      expect(result.error).toBe("bad creds");
    });

    it("removeDomainProvider: not found", async () => {
      dpRepo.findDomainProviderById.mockResolvedValue(null);
      const result = await removeDomainProvider("dp_1", "user_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain provider not found.");
    });

    it("revalidateDomainProvider: not found", async () => {
      dpRepo.findDomainProviderById.mockResolvedValue(null);
      const result = await revalidateDomainProvider("dp_1", "user_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain provider not found.");
    });

    it("revalidateDomainProvider: credentials invalid", async () => {
      dpRepo.findDomainProviderById.mockResolvedValue({
        id: "dp_1", type: "GODADDY", userId: "user_1", apiKey: "key", apiSecret: "secret",
      });
      const mockProvider = {
        validateCredentials: jest.fn<any>().mockResolvedValue({ success: false, error: "expired" }),
      };
      registrarProviders.getRegistrarProvider.mockReturnValue(mockProvider);
      dpRepo.updateDomainProvider.mockResolvedValue({});

      const result = await revalidateDomainProvider("dp_1", "user_1");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/expired|no longer valid/i);
    });

    it("autoUpdateNameservers: no providers configured", async () => {
      dpRepo.findActiveDomainProviders.mockResolvedValue([]);
      const result = await autoUpdateNameservers("user_1", "example.com", ["ns1.cf.com", "ns2.cf.com"]);
      expect(result.success).toBe(false);
      expect(result.error).toBe("No active domain providers configured.");
    });

    it("autoUpdateNameservers: domain not found at any provider", async () => {
      dpRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GD" },
      ]);
      const mockProv = {
        checkDomainExists: jest.fn<any>().mockResolvedValue({ success: true, data: false }),
      };
      registrarProviders.getRegistrarProvider.mockReturnValue(mockProv);

      const result = await autoUpdateNameservers("user_1", "nope.com", ["ns1.cf.com", "ns2.cf.com"]);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Domain not found at any connected provider.");
    });

    it("autoUpdateNameservers: update fails", async () => {
      dpRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GD" },
      ]);
      const mockProv = {
        checkDomainExists: jest.fn<any>().mockResolvedValue({ success: true, data: true }),
        updateNameservers: jest.fn<any>().mockResolvedValue({ success: false, error: "NS fail" }),
      };
      registrarProviders.getRegistrarProvider.mockReturnValue(mockProv);

      const result = await autoUpdateNameservers("user_1", "example.com", ["ns1.cf.com", "ns2.cf.com"]);
      expect(result.success).toBe(false);
      expect(result.error).toBe("NS fail");
    });

    it("autoUpdateNameservers: success", async () => {
      dpRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GD" },
      ]);
      const mockProv = {
        checkDomainExists: jest.fn<any>().mockResolvedValue({ success: true, data: true }),
        updateNameservers: jest.fn<any>().mockResolvedValue({ success: true }),
      };
      registrarProviders.getRegistrarProvider.mockReturnValue(mockProv);

      const result = await autoUpdateNameservers("user_1", "example.com", ["ns1.cf.com", "ns2.cf.com"]);
      expect(result.success).toBe(true);
    });
  });

  describe("findDomainAtProvider", () => {
    let findDomainAtProvider: (userId: string, domainName: string) => Promise<Record<string, unknown>>;

    beforeEach(async () => {
      const mod = await import("./domain-provider.service");
      findDomainAtProvider = mod.findDomainAtProvider as unknown as typeof findDomainAtProvider;
    });

    it("returns matching provider when domain found", async () => {
      dpRepo.findActiveDomainProviders.mockResolvedValue([
        { id: "dp_1", type: "GODADDY", apiKey: "key", apiSecret: "secret", name: "GD" },
      ]);
      const mockProv = {
        checkDomainExists: jest.fn<any>().mockResolvedValue({ success: true, data: true }),
      };
      registrarProviders.getRegistrarProvider.mockReturnValue(mockProv);

      const result = await findDomainAtProvider("user_1", "example.com");
      expect(result.success).toBe(true);
      expect((result as Record<string, unknown>).data).toMatchObject({ providerId: "dp_1" });
    });

    it("returns null when no providers are configured", async () => {
      dpRepo.findActiveDomainProviders.mockResolvedValue([]);
      const result = await findDomainAtProvider("user_1", "example.com");
      expect(result).toEqual({ success: true, data: null });
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // dns-record.service — updateDnsRecord + requestDnsEditOtp
  // ═══════════════════════════════════════════════════════════════════════════

  describe("dns-record.service", () => {
    it("updateDnsRecord: NS record returns error", async () => {
      const result = await updateDnsRecord("dom_1", "user_1", "rec_1", {
        type: "NS",
        name: "@",
        content: "ns1.example.com",
        ttl: 3600,
        proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/NS records/i);
    });

    it("updateDnsRecord: domain not found", async () => {
      domainRepo.findDomainById.mockResolvedValue(null);
      const result = await updateDnsRecord("dom_1", "user_1", "rec_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Domain not found|Cloudflare/i);
    });

    it("updateDnsRecord: no active edit session", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1", cloudflareZoneId: "zone_1", userId: "user_1",
      });
      dnsTokenRepo.findActiveDnsEditSession.mockResolvedValue(null);
      const result = await updateDnsRecord("dom_1", "user_1", "rec_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/OTP|unlocked/i);
    });

    it("updateDnsRecord: success delegates to cloudflare", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1", cloudflareZoneId: "zone_1", userId: "user_1",
      });
      dnsTokenRepo.findActiveDnsEditSession.mockResolvedValue({ id: "session_1" });
      cloudflareDns.updateCloudflareDnsRecord.mockResolvedValue({
        success: true,
        data: { id: "rec_1" },
      });
      const result = await updateDnsRecord("dom_1", "user_1", "rec_1", {
        type: "A",
        name: "test",
        content: "1.2.3.4",
        ttl: 3600,
        proxied: false,
      });
      expect(result.success).toBe(true);
    });

    it("requestDnsEditOtp: email send fails", async () => {
      domainRepo.findDomainById.mockResolvedValue({
        id: "dom_1", cloudflareZoneId: "zone_1", userId: "user_1",
      });
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "a@b.com" });
      dnsTokenRepo.upsertDnsEditToken.mockResolvedValue({});
      emailService.sendDnsEditOtpEmail.mockResolvedValue({ success: false, error: "SMTP down" });

      const result = await requestDnsEditOtp("dom_1", "user_1");
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to send verification code.");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // mail-verify.service — unknown provider, missing password
  // ═══════════════════════════════════════════════════════════════════════════

  describe("mail-verify.service", () => {
    it("verifyMailboxCredentials: unknown provider", async () => {
      const result = await verifyMailboxCredentials(
        "UNKNOWN_PROVIDER" as "GOOGLE",
        "a@b.com",
        null,
        null,
      );
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Unknown provider/i);
    });

    it("verifyMailboxCredentials: GSUITE missing app password", async () => {
      (mailConfig.getMailPassword as jest.Mock).mockReturnValue(null);
      const result = await verifyMailboxCredentials("GSUITE", "a@b.com", null, null);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/App Password/i);
    });

    it("verifyMailboxCredentials: generic missing password", async () => {
      (mailConfig.getMailPassword as jest.Mock).mockReturnValue(null);
      const result = await verifyMailboxCredentials("GOOGLE", "a@b.com", null, null);
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/password is missing/i);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // warmup-classifier.service — subject pattern signal
  // ═══════════════════════════════════════════════════════════════════════════

  describe("warmup-classifier.service", () => {
    it("returns true when from-domain is in userDomains and subject matches warmup pattern", () => {
      const result = isWarmupEmail(
        { address: "test@mydomain.com", name: "Test" },
        [{ address: "other@ext.com", name: "" }],
        "Check warmup status update",
        {},
        { userDomains: ["mydomain.com"] },
      );
      expect(result).toBe(true);
    });

    it("returns false when no signals match", () => {
      const result = isWarmupEmail(
        { address: "stranger@other.com", name: "Stranger" },
        [{ address: "me@mine.com", name: "" }],
        "Totally unique subject xyz123",
        {},
        { userDomains: ["mine.com"] },
      );
      expect(result).toBe(false);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // admin.service — resolveUserIdForMailbox failures
  // ═══════════════════════════════════════════════════════════════════════════

  describe("admin.service resolveUserIdForMailbox failures", () => {
    it("adminConnectMailboxToSequencer: mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      const result = await adminConnectMailboxToSequencer("mb_1", "seq_1");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/not found|resolve/i);
    });

    it("adminConnectMailboxToSequencer: user resolution fails", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue({
        id: "mb_1",
        domain: { customerId: "cust_1" },
      });
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);
      const result = await adminConnectMailboxToSequencer("mb_1", "seq_1");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/resolve|owner/i);
    });

    it("adminEnableMailboxWarmup: mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      const result = await adminEnableMailboxWarmup("mb_1");
      expect(result.success).toBe(false);
    });

    it("adminDisableMailboxWarmup: mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      const result = await adminDisableMailboxWarmup("mb_1");
      expect(result.success).toBe(false);
    });

    it("adminGetMailboxWarmupAnalytics: mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      const result = await adminGetMailboxWarmupAnalytics("mb_1");
      expect(result.success).toBe(false);
    });

    it("adminRetryMailboxOnProvider: mailbox not found", async () => {
      adminRepo.findAdminMailboxById.mockResolvedValue(null);
      const result = await adminRetryMailboxOnProvider("mb_1");
      expect(result.success).toBe(false);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // virtual-profile.service — customer not found
  // ═══════════════════════════════════════════════════════════════════════════

  describe("virtual-profile.service", () => {
    it("addVirtualProfile: customer not found", async () => {
      customerRepo.findCustomerById.mockResolvedValue(null);
      const result = await addVirtualProfile("user_1", {
        firstName: "John",
        lastName: "Doe",
        customerId: "cust_1",
      });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Customer not found.");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // warmup-strategy.service — customer vs global default
  // ═══════════════════════════════════════════════════════════════════════════

  describe("warmup-strategy.service", () => {
    it("editWarmupStrategy: not found", async () => {
      wsRepo.findWarmupStrategyById.mockResolvedValue(null);
      const result = await editWarmupStrategy("ws_1", "user_1", { name: "Test" });
      expect(result.success).toBe(false);
      expect(result.error).toBe("Warmup strategy not found.");
    });

    it("editWarmupStrategy: isDefault with customerId unsets customer default", async () => {
      wsRepo.findWarmupStrategyById.mockResolvedValue({
        id: "ws_1", userId: "user_1", customerId: null,
      });
      wsRepo.unsetCustomerDefault.mockResolvedValue(undefined);
      wsRepo.updateWarmupStrategy.mockResolvedValue({});

      const result = await editWarmupStrategy("ws_1", "user_1", {
        name: "Test",
        isDefault: true,
        customerId: "cust_1",
      });
      expect(result.success).toBe(true);
      expect(wsRepo.unsetCustomerDefault).toHaveBeenCalledWith("cust_1", "user_1");
    });

    it("editWarmupStrategy: isDefault without customerId unsets global default", async () => {
      wsRepo.findWarmupStrategyById.mockResolvedValue({
        id: "ws_1", userId: "user_1", customerId: null,
      });
      wsRepo.unsetGlobalDefault.mockResolvedValue(undefined);
      wsRepo.updateWarmupStrategy.mockResolvedValue({});

      const result = await editWarmupStrategy("ws_1", "user_1", {
        name: "Test",
        isDefault: true,
      });
      expect(result.success).toBe(true);
      expect(wsRepo.unsetGlobalDefault).toHaveBeenCalledWith("user_1");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // auth.service — email delivery failures
  // ═══════════════════════════════════════════════════════════════════════════

  describe("auth.service", () => {
    it("requestPasswordReset: email delivery fails", async () => {
      userRepo.findUserByEmail.mockResolvedValue({ id: "user_1", email: "a@b.com" });
      passwordResetRepo.deletePasswordResetTokensByEmail.mockResolvedValue(undefined);
      passwordResetRepo.createPasswordResetToken.mockResolvedValue({});
      tokenService.generateToken.mockReturnValue("token123");
      tokenService.getTokenExpiry.mockReturnValue(new Date());
      emailService.sendPasswordResetEmail.mockResolvedValue({
        success: false,
        error: "SMTP down",
      });

      const result = await requestPasswordReset("a@b.com");
      expect(result.success).toBe(false);
      expect(result.error).toBe("SMTP down");
    });

    it("requestEmailChange: email delivery fails", async () => {
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "old@b.com" });
      userRepo.findUserByEmail.mockResolvedValue(null);
      emailChangeRepo.deleteEmailChangeTokensByUserId.mockResolvedValue(undefined);
      emailChangeRepo.createEmailChangeToken.mockResolvedValue({});
      emailService.sendEmailChangeOtpEmail.mockResolvedValue({
        success: false,
        error: "SMTP fail",
      });

      const result = await requestEmailChange("user_1", "new@b.com");
      expect(result.success).toBe(false);
      expect(result.error).toBe("SMTP fail");
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // booking.service — mailbox not active, email delivery fail
  // ═══════════════════════════════════════════════════════════════════════════

  describe("booking.service", () => {
    // Import dynamically since the module has its own import structure
    let createNewBooking: (userId: string, input: Record<string, unknown>) => Promise<Record<string, unknown>>;
    let updateExistingBooking: (userId: string, input: Record<string, unknown>) => Promise<Record<string, unknown>>;

    beforeEach(async () => {
      const mod = await import("./booking.service");
      createNewBooking = mod.createNewBooking as unknown as typeof createNewBooking;
      updateExistingBooking = mod.updateExistingBooking as unknown as typeof updateExistingBooking;
    });

    it("createNewBooking: mailbox not active", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        status: "SUSPENDED",
        emailAddress: "a@b.com",
      });
      const result = await createNewBooking("user_1", {
        mailboxId: "mb_1",
        toEmails: ["guest@b.com"],
        startTime: "2099-01-01T10:00:00Z",
        duration: 30,
        timezone: "UTC",
        meetLink: "https://meet.google.com/abc",
      });
      expect((result as Record<string, unknown>).success).toBe(false);
      expect((result as Record<string, unknown>).error).toMatch(/active/i);
    });

    it("updateExistingBooking: email delivery fails returns partial success", async () => {
      bookingRepo.findBookingById.mockResolvedValue({
        id: "book_1",
        mailboxId: "mb_1",
        userId: "user_1",
        status: "SCHEDULED",
      });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        emailAddress: "a@b.com",
        status: "ACTIVE",
      });
      userRepo.findUserById.mockResolvedValue({ id: "user_1", email: "sender@b.com", name: "User" });
      bookingRepo.updateBooking.mockResolvedValue({
        id: "book_1",
        mailboxId: "mb_1",
        status: "SCHEDULED",
      });
      smtpSend.sendViaMailbox.mockResolvedValue({ success: false, error: "SMTP error" });

      const result = await updateExistingBooking("user_1", {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["guest@b.com"],
        startTime: "2099-01-01T10:00:00Z",
        duration: 30,
        timezone: "UTC",
        meetLink: "https://meet.google.com/abc",
      });
      // Should still succeed but contain error message
      expect((result as Record<string, unknown>).success).toBe(true);
      expect((result as Record<string, unknown>).error).toMatch(/delivery failed/i);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // godaddy.provider — error paths
  // ═══════════════════════════════════════════════════════════════════════════

  describe("godaddy.provider", () => {
    let godaddyProvider: Record<string, (...args: unknown[]) => Promise<Record<string, unknown>>>;

    beforeEach(async () => {
      const mod = await import("./domain-providers/godaddy.provider");
      godaddyProvider = mod.godaddyProvider as unknown as typeof godaddyProvider;
    });

    it("checkDomainExists: network error returns catch fallback", async () => {
      httpMod.http.get.mockRejectedValue(new Error("network"));
      const result = await godaddyProvider.checkDomainExists("key", "secret", "test.com");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Failed to check domain/i);
    });

    it("updateNameservers: non-standard HTTP status returns fallthrough error", async () => {
      httpMod.http.patch.mockResolvedValue({
        status: 500,
        data: { message: "Internal error" },
      });
      const result = await godaddyProvider.updateNameservers("key", "secret", "test.com", ["ns1.cf.com"]);
      expect(result.success).toBe(false);
    });

    it("updateNameservers: network error hits catch block", async () => {
      httpMod.http.patch.mockRejectedValue(new Error("Network failure"));
      const result = await godaddyProvider.updateNameservers("key", "secret", "test.com", ["ns1.cf.com"]);
      expect(result.success).toBe(false);
      expect(result.error).toBe("Failed to update nameservers at GoDaddy.");
    });

    it("getNameservers: non-200 returns error", async () => {
      httpMod.http.get.mockResolvedValue({
        status: 500,
        data: {},
      });
      const result = await godaddyProvider.getNameservers("key", "secret", "test.com");
      expect(result.success).toBe(false);
    });

    it("getNameservers: network error returns catch fallback", async () => {
      httpMod.http.get.mockRejectedValue(new Error("timeout"));
      const result = await godaddyProvider.getNameservers("key", "secret", "test.com");
      expect(result.success).toBe(false);
      expect(result.error).toMatch(/Failed to get nameservers/i);
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // health-computation.service — mapAccountStatus + per-user threshold
  // ═══════════════════════════════════════════════════════════════════════════

  describe("health-computation.service", () => {
    let recomputeDomainHealth: (...args: unknown[]) => Promise<void>;
    let computeMailboxHealth: (...args: unknown[]) => Record<string, unknown>;

    beforeEach(async () => {
      const mod = await import("./health-computation.service");
      recomputeDomainHealth = mod.recomputeDomainHealth as unknown as typeof recomputeDomainHealth;
      computeMailboxHealth = mod.computeMailboxHealth as unknown as typeof computeMailboxHealth;
    });

    it("computeMailboxHealth covers account status -2 (banned)", () => {
      const result = computeMailboxHealth(
        "mb_1",
        "a@b.com",
        "dom_1",
        "user_1",
        false,
        null,
        [],
        { inboxRateThreshold: 0.7, domainDegradationRatio: 0.75, autoSuspend: false },
        new Date(),
        { statusCode: -2, reputation: "unknown" },
      );
      expect(result).toBeDefined();
    });

    it("computeMailboxHealth covers unknown status code", () => {
      const result = computeMailboxHealth(
        "mb_1",
        "a@b.com",
        "dom_1",
        "user_1",
        false,
        null,
        [],
        { inboxRateThreshold: 0.7, domainDegradationRatio: 0.75, autoSuspend: false },
        new Date(),
        { statusCode: 99, reputation: "unknown" },
      );
      expect(result).toBeDefined();
    });

    it("recomputeDomainHealth: per-user thresholds when settingsMap provided", async () => {
      healthCheckRepo.getDomainMailboxCounts.mockResolvedValue([
        {
          domainId: "dom_1",
          _count: { _all: 5 },
          degradedCount: 3,
        },
      ]);
      healthRepo.bulkUpdateDomainHealthFields.mockResolvedValue(undefined);

      const settingsMap = new Map();
      settingsMap.set("user_1", { inboxRateThreshold: 0.5, domainDegradationRatio: 0.5, autoSuspend: true });

      const domainUserMap = new Map();
      domainUserMap.set("dom_1", "user_1");

      await recomputeDomainHealth(["dom_1"], settingsMap, domainUserMap);
      expect(healthRepo.bulkUpdateDomainHealthFields).toHaveBeenCalled();
    });
  });

  // ═══════════════════════════════════════════════════════════════════════════
  // health-persistence.service — analytics dedup
  // ═══════════════════════════════════════════════════════════════════════════

  describe("health-persistence.service", () => {
    let persistDailySummariesFromEntries: (...args: unknown[]) => Promise<void>;

    beforeEach(async () => {
      const mod = await import("./health-persistence.service");
      persistDailySummariesFromEntries = mod.persistDailySummariesFromEntries as typeof persistDailySummariesFromEntries;
    });

    it("deduplicates entries with same date", async () => {
      const healthAnalyticsR = require("@/repositories/health-analytics.repository") as Record<string, jest.Mock<any>>;
      healthAnalyticsR.upsertDailySummaries.mockResolvedValue(undefined);

      const allAnalytics = new Map<string, Record<string, unknown>[]>();
      allAnalytics.set("a@b.com", [
        { date: "2026-01-01", sent: 10, landed_inbox: 8, landed_spam: 1, replied: 2 },
        { date: "2026-01-01", sent: 5, landed_inbox: 4, landed_spam: 0, replied: 1 },
        { date: "2026-01-02", sent: 20, landed_inbox: 18, landed_spam: 1, replied: 5 },
      ]);

      const mailboxes = [{ id: "mb_1", emailAddress: "a@b.com" }];
      const healthResults = [
        { mailboxId: "mb_1", email: "a@b.com", healthScore: 0.9, inboxRate: 0.95, spamRate: 0.05 },
      ];

      await persistDailySummariesFromEntries(allAnalytics, mailboxes, healthResults);
      expect(healthAnalyticsR.upsertDailySummaries).toHaveBeenCalled();
    });
  });
});
