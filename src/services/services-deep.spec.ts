/**
 * Services Deep Tests — Coverage for uncovered methods in partially-tested services.
 *
 * Covers methods NOT tested in existing spec files:
 * - admin.service: updateMailboxPasswordAsAdmin, adminGetMailboxProviderAccount,
 *   adminDisconnectMailboxFromSequencer, adminConnectMailboxToSequencer,
 *   adminGetMailboxWarmupAnalytics, adminRetryMailboxOnProvider,
 *   adminUpdateMailboxWarmupConfig, confirmAndConnectMailbox edge cases
 * - warmup-strategy.service: resolveWarmupStrategy, getStrategyMailboxLinks,
 *   pushStrategyToSingleLink, pushStrategyToAllMailboxes
 * - onboarding.service: saveGeoData, changePhone, verifyPhoneChange,
 *   changeWhatsappPreference, getPhoneAndWhatsappSettings
 * - health-check.service: runHealthCheck with degraded, runSingleMailboxCheck edge cases
 * - warmup-overrides.service: resolveWarmupConfig, persistWarmupOverrides,
 *   getWarmupOverrides, clearWarmupOverrides
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ═════════════════════════════════════════════════════════════════════════════
// admin.service deep tests
// ═════════════════════════════════════════════════════════════════════════════

describe("AdminService (deep)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  // We need to set up mocks before each import
  function setupAdminMocks() {
    jest.mock("@/repositories/admin.repository", () => ({
      findMailboxesWithActiveNs: jest.fn<any>(),
      findAdminMailboxById: jest.fn<any>(),
      updateMailboxAdminFields: jest.fn<any>(),
      confirmMailboxAdmin: jest.fn<any>(),
      saveMailboxTotpSecret: jest.fn<any>(),
      saveMailboxAppPassword: jest.fn<any>(),
      updateMailboxPasswordAdmin: jest.fn<any>(),
      findUserIdByCustomerId: jest.fn<any>(),
    }));
    jest.mock("@/services/sequencer.service", () => ({
      connectMailboxToSequencer: jest.fn<any>(),
      disconnectMailboxFromSequencer: jest.fn<any>(),
      getMailboxProviderAccount: jest.fn<any>(),
      enableMailboxWarmup: jest.fn<any>(),
      disableMailboxWarmup: jest.fn<any>(),
      getMailboxWarmupAnalytics: jest.fn<any>(),
      retryMailboxOnProvider: jest.fn<any>(),
    }));
    jest.mock("@/services/mail-verify.service", () => ({
      verifyMailboxCredentials: jest.fn<any>(),
    }));
    jest.mock("@/services/warmup-overrides.service", () => ({
      persistWarmupOverrides: jest.fn<any>(),
      toIncomingConfig: jest.fn<any>().mockImplementation((d: Record<string, unknown>) => d),
    }));
    jest.mock("@/services/warmup-strategy.service", () => ({
      toWarmupConfig: jest.fn<any>().mockImplementation((d: Record<string, unknown>) => d),
      resolveProviderTagIds: jest.fn<any>().mockReturnValue([]),
    }));
    jest.mock("@/services/sequencer-providers/ctd-guard", () => ({
      enforceCtdConfig: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      extractEmailDomain: jest.fn<any>().mockReturnValue("example.com"),
    }));
    jest.mock("@/repositories/tag.repository", () => ({
      findTagsByIds: jest.fn<any>().mockResolvedValue([]),
    }));
    jest.mock("@/lib/mail-server-config", () => ({
      PROVIDER_MAIL_CONFIG: {
        GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
      },
      getMailPassword: jest.fn<any>((_p: string, pass: string, appPass: string | null) => appPass ?? pass),
    }));
    jest.mock("@/repositories/sequencer.repository", () => ({
      findSequencerMailboxesByMailbox: jest.fn<any>(),
    }));
    jest.mock("@/services/sequencer-providers", () => ({
      getProvider: jest.fn<any>(),
    }));
  }

  const baseMb = {
    id: "mb_1",
    emailAddress: "test@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    adminConfirmed: false,
    appPassword: null,
    domain: { customerId: "cust_1" },
    virtualProfile: { firstName: "John", lastName: "Doe" },
  };

  // ─── updateMailboxPasswordAsAdmin ──────────────────────────────────────

  describe("updateMailboxPasswordAsAdmin", () => {
    it("should update password for PENDING mailbox", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue({ ...baseMb, status: "PENDING" });
      adminRepo.updateMailboxPasswordAdmin.mockResolvedValue(undefined);

      const { updateMailboxPasswordAsAdmin } = require("@/services/admin.service");
      const result = await updateMailboxPasswordAsAdmin("mb_1", "newpass");

      expect(result.success).toBe(true);
      expect(adminRepo.updateMailboxPasswordAdmin).toHaveBeenCalledWith("mb_1", "newpass");
    });

    it("should fail for non-PENDING mailbox", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue({ ...baseMb, status: "ACTIVE" });

      const { updateMailboxPasswordAsAdmin } = require("@/services/admin.service");
      const result = await updateMailboxPasswordAsAdmin("mb_1", "newpass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("PENDING");
    });

    it("should fail when mailbox not found", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const { updateMailboxPasswordAsAdmin } = require("@/services/admin.service");
      const result = await updateMailboxPasswordAsAdmin("mb_1", "newpass");

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // ─── adminGetMailboxProviderAccount ────────────────────────────────────

  describe("adminGetMailboxProviderAccount", () => {
    it("should get provider account info for mailbox", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqService = require("@/services/sequencer.service");
      seqService.getMailboxProviderAccount.mockResolvedValue({
        success: true,
        data: { email: "test@example.com", status: 1 },
      });

      const { adminGetMailboxProviderAccount } = require("@/services/admin.service");
      const result = await adminGetMailboxProviderAccount("mb_1");

      expect(result.success).toBe(true);
      expect(seqService.getMailboxProviderAccount).toHaveBeenCalledWith("mb_1", "user_1");
    });

    it("should fail when mailbox not found", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const { adminGetMailboxProviderAccount } = require("@/services/admin.service");
      const result = await adminGetMailboxProviderAccount("mb_1");

      expect(result.success).toBe(false);
    });

    it("should fail when userId cannot be resolved", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const { adminGetMailboxProviderAccount } = require("@/services/admin.service");
      const result = await adminGetMailboxProviderAccount("mb_1");

      expect(result.success).toBe(false);
    });
  });

  // ─── adminDisconnectMailboxFromSequencer ───────────────────────────────

  describe("adminDisconnectMailboxFromSequencer", () => {
    it("should disconnect mailbox from sequencer", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqService = require("@/services/sequencer.service");
      seqService.disconnectMailboxFromSequencer.mockResolvedValue({ success: true });

      const { adminDisconnectMailboxFromSequencer } = require("@/services/admin.service");
      const result = await adminDisconnectMailboxFromSequencer("mb_1", "seq_1");

      expect(result.success).toBe(true);
      expect(seqService.disconnectMailboxFromSequencer).toHaveBeenCalledWith("mb_1", "seq_1", "user_1");
    });

    it("should fail when userId cannot be resolved", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const { adminDisconnectMailboxFromSequencer } = require("@/services/admin.service");
      const result = await adminDisconnectMailboxFromSequencer("mb_1", "seq_1");

      expect(result.success).toBe(false);
    });
  });

  // ─── adminConnectMailboxToSequencer ────────────────────────────────────

  describe("adminConnectMailboxToSequencer", () => {
    it("should connect mailbox to sequencer", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqService = require("@/services/sequencer.service");
      seqService.connectMailboxToSequencer.mockResolvedValue({ success: true });

      const { adminConnectMailboxToSequencer } = require("@/services/admin.service");
      const result = await adminConnectMailboxToSequencer("mb_1", "seq_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── adminGetMailboxWarmupAnalytics ────────────────────────────────────

  describe("adminGetMailboxWarmupAnalytics", () => {
    it("should get warmup analytics for mailbox", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqService = require("@/services/sequencer.service");
      seqService.getMailboxWarmupAnalytics.mockResolvedValue({
        success: true,
        data: [{ email: "test@example.com", date: "2026-02-20", sent: 20 }],
      });

      const { adminGetMailboxWarmupAnalytics } = require("@/services/admin.service");
      const result = await adminGetMailboxWarmupAnalytics("mb_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── adminRetryMailboxOnProvider ───────────────────────────────────────

  describe("adminRetryMailboxOnProvider", () => {
    it("should retry mailbox on provider", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqService = require("@/services/sequencer.service");
      seqService.retryMailboxOnProvider.mockResolvedValue({ success: true });

      const { adminRetryMailboxOnProvider } = require("@/services/admin.service");
      const result = await adminRetryMailboxOnProvider("mb_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── adminUpdateMailboxWarmupConfig ────────────────────────────────────

  describe("adminUpdateMailboxWarmupConfig", () => {
    it("should update warmup config and push to provider", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqRepo = require("@/repositories/sequencer.repository");
      seqRepo.findSequencerMailboxesByMailbox.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "test@example.com",
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);

      const mockProvider = {
        startWarmup: jest.fn<any>().mockResolvedValue({ success: true }),
        trackingSubdomain: "cb",
        trackingCnameTarget: "prox.itrackly.com",
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const { adminUpdateMailboxWarmupConfig } = require("@/services/admin.service");
      const result = await adminUpdateMailboxWarmupConfig({
        mailboxId: "mb_1",
        dailyWarmupLimit: 30,
        incrementPerDay: 3,
        disableSlowRamp: false,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(result.success).toBe(true);
    });

    it("should fail when mailbox has no sequencer connection", async () => {
      setupAdminMocks();

      const seqRepo = require("@/repositories/sequencer.repository");
      seqRepo.findSequencerMailboxesByMailbox.mockResolvedValue([]);

      const { adminUpdateMailboxWarmupConfig } = require("@/services/admin.service");
      const result = await adminUpdateMailboxWarmupConfig({
        mailboxId: "mb_1",
        dailyWarmupLimit: 30,
        incrementPerDay: 3,
        disableSlowRamp: false,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not connected");
    });
  });

  // ─── confirmAndConnectMailbox edge cases ──────────────────────────────

  describe("confirmAndConnectMailbox (edge cases)", () => {
    it("should fail when mailbox is already confirmed", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue({ ...baseMb, adminConfirmed: true });

      const { confirmAndConnectMailbox } = require("@/services/admin.service");
      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("already confirmed");
    });

    it("should fail when provider is unknown", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue({ ...baseMb, provider: "UNKNOWN_PROVIDER" });

      const { confirmAndConnectMailbox } = require("@/services/admin.service");
      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Unknown provider");
    });

    it("should fail when mail password is not configured", async () => {
      setupAdminMocks();
      const mailConfig = require("@/lib/mail-server-config");
      mailConfig.getMailPassword.mockReturnValue(null);

      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue({
        ...baseMb,
        password: null,
        appPassword: null,
      });

      const { confirmAndConnectMailbox } = require("@/services/admin.service");
      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("password");
    });

    it("should fail when userId cannot be resolved after confirmation", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      adminRepo.findUserIdByCustomerId.mockResolvedValue(null);

      const { confirmAndConnectMailbox } = require("@/services/admin.service");
      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("resolve");
    });

    it("should report error when sequencer connection fails", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.confirmMailboxAdmin.mockResolvedValue(undefined);
      adminRepo.findUserIdByCustomerId.mockResolvedValue("user_1");

      const seqService = require("@/services/sequencer.service");
      seqService.connectMailboxToSequencer.mockResolvedValue({
        success: false,
        error: "Provider API error",
      });

      const { confirmAndConnectMailbox } = require("@/services/admin.service");
      const result = await confirmAndConnectMailbox("mb_1", "seq_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("sequencer connection failed");
    });
  });

  // ─── saveAppPassword / saveTotpSecret edge cases ──────────────────────

  describe("saveAppPassword / saveTotpSecret (not found)", () => {
    it("saveAppPassword should fail if mailbox not found", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const { saveAppPassword } = require("@/services/admin.service");
      const result = await saveAppPassword("nonexistent", "pass");
      expect(result.success).toBe(false);
    });

    it("saveTotpSecret should fail if mailbox not found", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const { saveTotpSecret } = require("@/services/admin.service");
      const result = await saveTotpSecret("nonexistent", "secret");
      expect(result.success).toBe(false);
    });

    it("saveAppPassword should save empty string as null", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.saveMailboxAppPassword.mockResolvedValue(undefined);

      const { saveAppPassword } = require("@/services/admin.service");
      const result = await saveAppPassword("mb_1", "");
      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxAppPassword).toHaveBeenCalledWith("mb_1", null);
    });

    it("saveTotpSecret should save empty string as null", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.saveMailboxTotpSecret.mockResolvedValue(undefined);

      const { saveTotpSecret } = require("@/services/admin.service");
      const result = await saveTotpSecret("mb_1", "");
      expect(result.success).toBe(true);
      expect(adminRepo.saveMailboxTotpSecret).toHaveBeenCalledWith("mb_1", null);
    });
  });

  // ─── updateAdminMailbox edge cases ────────────────────────────────────

  describe("updateAdminMailbox (edge cases)", () => {
    it("should fail when mailbox not found", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(null);

      const { updateAdminMailbox } = require("@/services/admin.service");
      const result = await updateAdminMailbox("nonexistent", { adminNotes: "test" });
      expect(result.success).toBe(false);
    });

    it("should convert empty strings to null", async () => {
      setupAdminMocks();
      const adminRepo = require("@/repositories/admin.repository");
      adminRepo.findAdminMailboxById.mockResolvedValue(baseMb);
      adminRepo.updateMailboxAdminFields.mockResolvedValue(undefined);

      const { updateAdminMailbox } = require("@/services/admin.service");
      const result = await updateAdminMailbox("mb_1", { appPassword: "", totpSecret: "" });
      expect(result.success).toBe(true);
      expect(adminRepo.updateMailboxAdminFields).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ appPassword: null, totpSecret: null }),
      );
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// warmup-strategy.service deep tests
// ═════════════════════════════════════════════════════════════════════════════

describe("WarmupStrategyService (deep)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  function setupWarmupMocks() {
    // Unmock the module under test (may have been mocked by earlier describe blocks)
    jest.unmock("@/services/warmup-strategy.service");
    jest.mock("@/repositories/warmup-strategy.repository", () => ({
      findAllWarmupStrategies: jest.fn<any>(),
      findWarmupStrategyById: jest.fn<any>(),
      findDefaultWarmupStrategy: jest.fn<any>(),
      findDefaultStrategyForCustomer: jest.fn<any>(),
      createWarmupStrategy: jest.fn<any>(),
      updateWarmupStrategy: jest.fn<any>(),
      deleteWarmupStrategy: jest.fn<any>(),
      unsetGlobalDefault: jest.fn<any>(),
      unsetCustomerDefault: jest.fn<any>(),
      findActiveLinksForStrategy: jest.fn<any>(),
    }));
    jest.mock("@/repositories/mailbox.repository", () => ({
      findMailboxById: jest.fn<any>(),
    }));
    jest.mock("@/repositories/domain.repository", () => ({
      findDomainById: jest.fn<any>(),
    }));
    jest.mock("@/services/sequencer-providers", () => ({
      getProvider: jest.fn<any>(),
    }));
    jest.mock("@/services/warmup-overrides.service", () => ({
      mergeWarmupConfig: jest.fn<any>().mockImplementation((strategy: Record<string, unknown>) => strategy),
    }));
    jest.mock("@/services/sequencer-providers/ctd-guard", () => ({
      guardCtdConfig: jest.fn<any>().mockResolvedValue({ success: true, data: null, message: "" }),
      extractEmailDomain: jest.fn<any>().mockReturnValue("example.com"),
    }));
  }

  const baseStrategy = {
    id: "ws_1",
    name: "Default",
    isDefault: true,
    customerId: null,
    dailyWarmupLimit: 20,
    incrementPerDay: 2,
    disableSlowRamp: true,
    weekdaysOnly: false,
    readEmulation: true,
    warmCustomTrackingDomain: false,
    openRate: 87,
    replyRate: 87,
    spamProtection: 100,
    markImportant: 36,
    tags: [],
  };

  // ─── resolveWarmupStrategy ─────────────────────────────────────────────

  describe("resolveWarmupStrategy", () => {
    it("should return per-mailbox strategy if set", async () => {
      setupWarmupMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: "ws_1",
        domainId: "dom_1",
      });
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);

      const { resolveWarmupStrategy } = require("@/services/warmup-strategy.service");
      const result = await resolveWarmupStrategy("mb_1", "user_1");
      expect(result).toEqual(baseStrategy);
    });

    it("should fall back to customer default", async () => {
      setupWarmupMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: true,
      });
      const domainRepo = require("@/repositories/domain.repository");
      domainRepo.findDomainById.mockResolvedValue({ customerId: "cust_1" });
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findDefaultStrategyForCustomer.mockResolvedValue({ ...baseStrategy, customerId: "cust_1" });

      const { resolveWarmupStrategy } = require("@/services/warmup-strategy.service");
      const result = await resolveWarmupStrategy("mb_1", "user_1");
      expect(result).toBeDefined();
      expect(result!.customerId).toBe("cust_1");
    });

    it("should fall back to global default when no customer strategy", async () => {
      setupWarmupMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: true,
      });
      const domainRepo = require("@/repositories/domain.repository");
      domainRepo.findDomainById.mockResolvedValue({ customerId: "cust_1" });
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findDefaultStrategyForCustomer.mockResolvedValue(null);
      warmupRepo.findDefaultWarmupStrategy.mockResolvedValue(baseStrategy);

      const { resolveWarmupStrategy } = require("@/services/warmup-strategy.service");
      const result = await resolveWarmupStrategy("mb_1", "user_1");
      expect(result).toEqual(baseStrategy);
    });

    it("should return null when mailbox not found", async () => {
      setupWarmupMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const { resolveWarmupStrategy } = require("@/services/warmup-strategy.service");
      const result = await resolveWarmupStrategy("mb_1", "user_1");
      expect(result).toBeNull();
    });
  });

  // ─── getStrategyMailboxLinks ───────────────────────────────────────────

  describe("getStrategyMailboxLinks", () => {
    it("should return active links for strategy", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "sm_1",
          mailbox: { emailAddress: "test@example.com" },
          sequencer: { type: "INSTANTLY" },
        },
      ]);

      const { getStrategyMailboxLinks } = require("@/services/warmup-strategy.service");
      const result = await getStrategyMailboxLinks("ws_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(1);
      expect(result.data![0].emailAddress).toBe("test@example.com");
    });

    it("should fail when strategy not found", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const { getStrategyMailboxLinks } = require("@/services/warmup-strategy.service");
      const result = await getStrategyMailboxLinks("ws_1", "user_1");
      expect(result.success).toBe(false);
    });

    it("should fail when no active links", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([]);

      const { getStrategyMailboxLinks } = require("@/services/warmup-strategy.service");
      const result = await getStrategyMailboxLinks("ws_1", "user_1");
      expect(result.success).toBe(false);
      expect(result.error).toContain("No active");
    });
  });

  // ─── pushStrategyToSingleLink ──────────────────────────────────────────

  describe("pushStrategyToSingleLink", () => {
    it("should push config to a single link", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "test@example.com",
          mailbox: { emailAddress: "test@example.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);

      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: true }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const { pushStrategyToSingleLink } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToSingleLink("ws_1", "sm_1", "user_1");

      expect(result.success).toBe(true);
    });

    it("should fail when strategy not found", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const { pushStrategyToSingleLink } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToSingleLink("ws_1", "sm_1", "user_1");
      expect(result.success).toBe(false);
    });

    it("should fail when link not found in active links", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([]);

      const { pushStrategyToSingleLink } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToSingleLink("ws_1", "sm_99", "user_1");
      expect(result.success).toBe(false);
    });
  });

  // ─── pushStrategyToAllMailboxes ────────────────────────────────────────

  describe("pushStrategyToAllMailboxes", () => {
    it("should push config to all active mailboxes", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "test1@example.com",
          mailbox: { emailAddress: "test1@example.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
        {
          id: "sm_2",
          providerAccountId: "test2@example.com",
          mailbox: { emailAddress: "test2@example.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);

      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: true }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const { pushStrategyToAllMailboxes } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToAllMailboxes("ws_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ updated: 2, failed: 0 });
    });

    it("should track failures", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "sm_1",
          providerAccountId: "test@example.com",
          mailbox: { emailAddress: "test@example.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);

      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: false, error: "API error" }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const { pushStrategyToAllMailboxes } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToAllMailboxes("ws_1", "user_1");

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ updated: 0, failed: 1 });
    });

    it("should fail when strategy not found", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const { pushStrategyToAllMailboxes } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToAllMailboxes("ws_1", "user_1");
      expect(result.success).toBe(false);
    });

    it("should fail when no active links", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue(baseStrategy);
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([]);

      const { pushStrategyToAllMailboxes } = require("@/services/warmup-strategy.service");
      const result = await pushStrategyToAllMailboxes("ws_1", "user_1");
      expect(result.success).toBe(false);
    });
  });

  // ─── editWarmupStrategy with customer scope ────────────────────────────

  describe("editWarmupStrategy (customer-scoped default)", () => {
    it("should unset customer default when promoting to default", async () => {
      setupWarmupMocks();
      const warmupRepo = require("@/repositories/warmup-strategy.repository");
      warmupRepo.findWarmupStrategyById.mockResolvedValue({
        ...baseStrategy,
        customerId: "cust_1",
        isDefault: false,
      });
      warmupRepo.unsetCustomerDefault.mockResolvedValue(undefined);
      warmupRepo.updateWarmupStrategy.mockResolvedValue(undefined);

      const { editWarmupStrategy } = require("@/services/warmup-strategy.service");
      const result = await editWarmupStrategy("ws_1", "user_1", {
        isDefault: true,
        customerId: "cust_1",
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetCustomerDefault).toHaveBeenCalledWith("cust_1", "user_1");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// onboarding.service deep tests
// ═════════════════════════════════════════════════════════════════════════════

describe("OnboardingService (deep)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  function setupOnboardingMocks() {
    jest.mock("@/repositories/onboarding.repository", () => ({
      findOnboardingByUserId: jest.fn<any>(),
      createOnboarding: jest.fn<any>(),
      updatePhoneOtp: jest.fn<any>(),
      markPhoneVerified: jest.fn<any>(),
      updateWhatsappConsent: jest.fn<any>(),
      updateGeoData: jest.fn<any>(),
      updateMarketingFocus: jest.fn<any>(),
      updateBusinessType: jest.fn<any>(),
      updateBiggestPainPoint: jest.fn<any>(),
      updateMailboxCount: jest.fn<any>(),
      updateCurrentTools: jest.fn<any>(),
      updateTargetSectors: jest.fn<any>(),
      updateTeamSize: jest.fn<any>(),
      updateExperienceDuration: jest.fn<any>(),
      updateExpectedReplyRates: jest.fn<any>(),
      updateReferralSources: jest.fn<any>(),
      updateMonthlyBudget: jest.fn<any>(),
      updateGoals: jest.fn<any>(),
      updatePhoneSettings: jest.fn<any>(),
      updateWhatsappSettings: jest.fn<any>(),
      markPhoneVerifiedSettings: jest.fn<any>(),
    }));
    jest.mock("@/lib/twilio", () => ({
      sendSms: jest.fn<any>(),
      generateOtp: jest.fn<any>().mockReturnValue("654321"),
      getOtpExpiry: jest.fn<any>().mockReturnValue(new Date("2026-02-20T12:00:00Z")),
    }));
  }

  const USER_ID = "user_1";

  // ─── saveGeoData ──────────────────────────────────────────────────────

  describe("saveGeoData", () => {
    it("should save geographic data from IP lookup", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.updateGeoData.mockResolvedValue(undefined);

      const { saveGeoData } = require("@/services/onboarding.service");
      const geoData = {
        ip: "1.2.3.4",
        city: "Mumbai",
        region: "Maharashtra",
        country: "IN",
        loc: "19.0760,72.8777",
        org: "AS12345",
        timezone: "Asia/Kolkata",
      };
      const result = await saveGeoData(USER_ID, geoData);

      expect(result.success).toBe(true);
      expect(repo.updateGeoData).toHaveBeenCalledWith(USER_ID, geoData);
    });
  });

  // ─── changePhone ──────────────────────────────────────────────────────

  describe("changePhone", () => {
    it("should reset verification and send OTP to new phone", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.updatePhoneSettings.mockResolvedValue(undefined);
      repo.updatePhoneOtp.mockResolvedValue(undefined);

      const twilio = require("@/lib/twilio");
      twilio.sendSms.mockResolvedValue({ success: true });

      const { changePhone } = require("@/services/onboarding.service");
      const result = await changePhone(USER_ID, "+9876543210");

      expect(result.success).toBe(true);
      expect(repo.updatePhoneSettings).toHaveBeenCalledWith(USER_ID, {
        phone: "+9876543210",
        phoneVerified: false,
      });
      expect(repo.updatePhoneOtp).toHaveBeenCalled();
      expect(twilio.sendSms).toHaveBeenCalledWith("+9876543210", expect.stringContaining("654321"));
    });

    it("should fail when SMS sending fails", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.updatePhoneSettings.mockResolvedValue(undefined);
      repo.updatePhoneOtp.mockResolvedValue(undefined);

      const twilio = require("@/lib/twilio");
      twilio.sendSms.mockResolvedValue({ success: false, error: "SMS failed" });

      const { changePhone } = require("@/services/onboarding.service");
      const result = await changePhone(USER_ID, "+9876543210");

      expect(result.success).toBe(false);
    });
  });

  // ─── verifyPhoneChange ────────────────────────────────────────────────

  describe("verifyPhoneChange", () => {
    it("should verify OTP and mark phone as verified", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: "654321",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });
      repo.markPhoneVerifiedSettings.mockResolvedValue(undefined);

      const { verifyPhoneChange } = require("@/services/onboarding.service");
      const result = await verifyPhoneChange(USER_ID, "+9876543210", "654321");

      expect(result.success).toBe(true);
      expect(repo.markPhoneVerifiedSettings).toHaveBeenCalledWith(USER_ID);
    });

    it("should fail when record not found", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue(null);

      const { verifyPhoneChange } = require("@/services/onboarding.service");
      const result = await verifyPhoneChange(USER_ID, "+9876543210", "654321");
      expect(result.success).toBe(false);
    });

    it("should fail on phone mismatch", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1111111111",
        phoneOtp: "654321",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });

      const { verifyPhoneChange } = require("@/services/onboarding.service");
      const result = await verifyPhoneChange(USER_ID, "+9876543210", "654321");
      expect(result.success).toBe(false);
      expect(result.error).toContain("mismatch");
    });

    it("should fail on expired OTP", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: "654321",
        phoneOtpExpiresAt: new Date("2026-01-01"),
      });

      const { verifyPhoneChange } = require("@/services/onboarding.service");
      const result = await verifyPhoneChange(USER_ID, "+9876543210", "654321");
      expect(result.success).toBe(false);
      expect(result.error).toContain("expired");
    });

    it("should fail on wrong OTP", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: "654321",
        phoneOtpExpiresAt: new Date("2026-12-31"),
      });

      const { verifyPhoneChange } = require("@/services/onboarding.service");
      const result = await verifyPhoneChange(USER_ID, "+9876543210", "000000");
      expect(result.success).toBe(false);
      expect(result.error).toContain("Invalid OTP");
    });

    it("should fail when no OTP was sent", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue({
        phone: "+9876543210",
        phoneOtp: null,
        phoneOtpExpiresAt: null,
      });

      const { verifyPhoneChange } = require("@/services/onboarding.service");
      const result = await verifyPhoneChange(USER_ID, "+9876543210", "654321");
      expect(result.success).toBe(false);
      expect(result.error).toContain("No OTP");
    });
  });

  // ─── changeWhatsappPreference ─────────────────────────────────────────

  describe("changeWhatsappPreference", () => {
    it("should update whatsapp preference", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.updateWhatsappSettings.mockResolvedValue(undefined);

      const { changeWhatsappPreference } = require("@/services/onboarding.service");
      const result = await changeWhatsappPreference(USER_ID, true);

      expect(result.success).toBe(true);
      expect(repo.updateWhatsappSettings).toHaveBeenCalledWith(USER_ID, true);
    });

    it("should allow opting out", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.updateWhatsappSettings.mockResolvedValue(undefined);

      const { changeWhatsappPreference } = require("@/services/onboarding.service");
      const result = await changeWhatsappPreference(USER_ID, false);

      expect(result.success).toBe(true);
      expect(repo.updateWhatsappSettings).toHaveBeenCalledWith(USER_ID, false);
    });
  });

  // ─── getPhoneAndWhatsappSettings ──────────────────────────────────────

  describe("getPhoneAndWhatsappSettings", () => {
    it("should return phone and whatsapp settings", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue({
        phone: "+1234567890",
        phoneVerified: true,
        whatsappConsent: true,
      });

      const { getPhoneAndWhatsappSettings } = require("@/services/onboarding.service");
      const result = await getPhoneAndWhatsappSettings(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({
        phone: "+1234567890",
        phoneVerified: true,
        whatsappConsent: true,
      });
    });

    it("should fail when record not found", async () => {
      setupOnboardingMocks();
      const repo = require("@/repositories/onboarding.repository");
      repo.findOnboardingByUserId.mockResolvedValue(null);

      const { getPhoneAndWhatsappSettings } = require("@/services/onboarding.service");
      const result = await getPhoneAndWhatsappSettings(USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// health-check.service deep tests
// ═════════════════════════════════════════════════════════════════════════════

describe("HealthCheckService (deep)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  function setupHealthMocks() {
    jest.mock("@/repositories/health-check.repository", () => ({
      findDistinctUserIdsWithActiveMailboxes: jest.fn<any>(),
      findActiveMailboxesWithSequencerForUser: jest.fn<any>(),
      findActiveMailboxWithSequencer: jest.fn<any>(),
    }));
    jest.mock("@/repositories/health.repository", () => ({
      updateMailboxHealthFields: jest.fn<any>(),
    }));
    jest.mock("@/repositories/health-settings.repository", () => ({
      findAllHealthSettings: jest.fn<any>(),
      findHealthSettingsByUserId: jest.fn<any>(),
    }));
    jest.mock("@/services/health-suspend.service", () => ({
      suspendMailbox: jest.fn<any>(),
    }));
    jest.mock("@/services/health-computation.service", () => ({
      HEALTH_CONSTANTS: {
        INBOX_RATE_THRESHOLD: 0.9,
        DOMAIN_DEGRADED_RATIO: 0.75,
        CHECK_INTERVAL_HOURS: 6,
        ANALYTICS_LOOKBACK_DAYS: 7,
        MIN_SENT_FOR_EVALUATION: 10,
      },
      resolveThresholds: jest.fn<any>().mockReturnValue({
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
        autoSuspend: false,
      }),
      computeMailboxHealth: jest.fn<any>(),
      recomputeDomainHealth: jest.fn<any>().mockResolvedValue(undefined),
    }));
    jest.mock("@/services/health-persistence.service", () => ({
      persistHealthResults: jest.fn<any>().mockResolvedValue(undefined),
      persistDailySummariesFromEntries: jest.fn<any>().mockResolvedValue(undefined),
      applyHealthUpdates: jest.fn<any>().mockResolvedValue({ degradedCount: 0, recoveredCount: 0 }),
    }));
    jest.mock("@/services/sequencer-providers", () => ({
      getProvider: jest.fn<any>(),
    }));
  }

  // ─── runHealthCheck with multiple users ────────────────────────────────

  describe("runHealthCheck (multiple users)", () => {
    it("should process multiple users and aggregate results", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1", "user_2"]);

      const settingsRepo = require("@/repositories/health-settings.repository");
      settingsRepo.findAllHealthSettings.mockResolvedValue([
        { userId: "user_1", autoSuspend: true, inboxRateThreshold: 0.9, domainDegradationRatio: 0.75 },
      ]);

      repo.findActiveMailboxesWithSequencerForUser
        .mockResolvedValueOnce([
          {
            id: "mb_1",
            emailAddress: "user1@example.com",
            domainId: "dom_1",
            isDegraded: false,
            degradedAt: null,
            sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key1" } }],
          },
        ])
        .mockResolvedValueOnce([
          {
            id: "mb_2",
            emailAddress: "user2@example.com",
            domainId: "dom_2",
            isDegraded: false,
            degradedAt: null,
            sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key2" } }],
          },
        ]);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "user1@example.com", date: "2026-02-20", sent: 50, landed_inbox: 45, landed_spam: 5, replied: 5, health_score: 0.9 }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const computation = require("@/services/health-computation.service");
      computation.computeMailboxHealth
        .mockReturnValueOnce({
          mailboxId: "mb_1", email: "user1@example.com",
          domainId: "dom_1", userId: "user_1",
          healthScore: 0.9, isDegraded: false, degradedAt: null,
        })
        .mockReturnValueOnce({
          mailboxId: "mb_2", email: "user2@example.com",
          domainId: "dom_2", userId: "user_2",
          healthScore: 0.85, isDegraded: true, degradedAt: new Date(),
        });

      const persistence = require("@/services/health-persistence.service");
      persistence.applyHealthUpdates
        .mockResolvedValueOnce({ degradedCount: 0, recoveredCount: 0 })
        .mockResolvedValueOnce({ degradedCount: 1, recoveredCount: 0 });

      const { runHealthCheck } = require("@/services/health-check.service");
      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data!.checked).toBe(2);
      expect(result.data!.degraded).toBe(1);
    });

    it("should handle exception and return error", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findDistinctUserIdsWithActiveMailboxes.mockRejectedValue(new Error("DB connection lost"));

      const settingsRepo = require("@/repositories/health-settings.repository");
      settingsRepo.findAllHealthSettings.mockResolvedValue([]);

      const { runHealthCheck } = require("@/services/health-check.service");
      const result = await runHealthCheck();

      expect(result.success).toBe(false);
      expect(result.error).toContain("DB connection lost");
    });

    it("should skip users with no active mailboxes", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findDistinctUserIdsWithActiveMailboxes.mockResolvedValue(["user_1"]);
      repo.findActiveMailboxesWithSequencerForUser.mockResolvedValue([]);

      const settingsRepo = require("@/repositories/health-settings.repository");
      settingsRepo.findAllHealthSettings.mockResolvedValue([]);

      const persistence = require("@/services/health-persistence.service");

      const { runHealthCheck } = require("@/services/health-check.service");
      const result = await runHealthCheck();

      expect(result.success).toBe(true);
      expect(result.data!.checked).toBe(0);
      expect(persistence.persistHealthResults).not.toHaveBeenCalled();
    });
  });

  // ─── runSingleMailboxCheck edge cases ──────────────────────────────────

  describe("runSingleMailboxCheck (edge cases)", () => {
    it("should fail when no active sequencer connection", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [],
      });

      const { runSingleMailboxCheck } = require("@/services/health-check.service");
      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("No active sequencer");
    });

    it("should fail when analytics fetch fails", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
      });

      const settingsRepo = require("@/repositories/health-settings.repository");
      settingsRepo.findHealthSettingsByUserId.mockResolvedValue(null);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({ success: false, error: "API error" }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const { runSingleMailboxCheck } = require("@/services/health-check.service");
      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("API error");
    });

    it("should trigger auto-suspend for degraded mailbox", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
      });

      const settingsRepo = require("@/repositories/health-settings.repository");
      settingsRepo.findHealthSettingsByUserId.mockResolvedValue({
        autoSuspend: true,
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
      });

      const computation = require("@/services/health-computation.service");
      computation.resolveThresholds.mockReturnValue({
        inboxRateThreshold: 0.9,
        domainDegradationRatio: 0.75,
        autoSuspend: true,
      });

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "test@example.com", date: "2026-02-20", sent: 50, landed_inbox: 30, landed_spam: 20, replied: 2, health_score: 0.6 }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      computation.computeMailboxHealth.mockReturnValue({
        mailboxId: "mb_1",
        email: "test@example.com",
        domainId: "dom_1",
        userId: "user_1",
        healthScore: 0.6,
        isDegraded: true,
        degradedAt: new Date(),
      });

      const healthRepoMod = require("@/repositories/health.repository");
      healthRepoMod.updateMailboxHealthFields.mockResolvedValue(undefined);

      const suspendService = require("@/services/health-suspend.service");
      suspendService.suspendMailbox.mockResolvedValue({ success: true });

      const { runSingleMailboxCheck } = require("@/services/health-check.service");
      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(true);
      expect(suspendService.suspendMailbox).toHaveBeenCalledWith("mb_1");
    });

    it("should handle exception and return error message", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findActiveMailboxWithSequencer.mockRejectedValue(new Error("DB error"));

      const { runSingleMailboxCheck } = require("@/services/health-check.service");
      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("DB error");
    });

    it("should return error when computeMailboxHealth returns null (insufficient data)", async () => {
      setupHealthMocks();
      const repo = require("@/repositories/health-check.repository");
      repo.findActiveMailboxWithSequencer.mockResolvedValue({
        id: "mb_1",
        emailAddress: "test@example.com",
        domainId: "dom_1",
        isDegraded: false,
        degradedAt: null,
        domain: { customer: { userId: "user_1" } },
        sequencerMailboxes: [{ sequencer: { type: "INSTANTLY", apiKey: "key" } }],
      });

      const settingsRepo = require("@/repositories/health-settings.repository");
      settingsRepo.findHealthSettingsByUserId.mockResolvedValue(null);

      const mockProvider = {
        getWarmupAnalytics: jest.fn<any>().mockResolvedValue({
          success: true,
          data: [{ email: "test@example.com", date: "2026-02-20", sent: 2, landed_inbox: 2, landed_spam: 0, replied: 0, health_score: 1 }],
        }),
        getAccount: jest.fn<any>().mockResolvedValue({ success: true, data: null }),
      };
      const providers = require("@/services/sequencer-providers");
      providers.getProvider.mockReturnValue(mockProvider);

      const computation = require("@/services/health-computation.service");
      computation.computeMailboxHealth.mockReturnValue(null);

      const { runSingleMailboxCheck } = require("@/services/health-check.service");
      const result = await runSingleMailboxCheck("mb_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("Insufficient data");
    });
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// warmup-overrides.service deep tests
// ═════════════════════════════════════════════════════════════════════════════

describe("WarmupOverridesService (deep)", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    jest.resetModules();
  });

  function setupOverrideMocks() {
    // Unmock the module under test (may have been mocked by earlier describe blocks)
    jest.unmock("@/services/warmup-overrides.service");
    jest.mock("@/services/warmup-strategy.service", () => ({
      resolveWarmupStrategy: jest.fn<any>(),
    }));
    jest.mock("@/repositories/mailbox.repository", () => ({
      findMailboxWarmupOverrides: jest.fn<any>(),
      updateMailboxWarmupOverrides: jest.fn<any>(),
      clearMailboxWarmupOverrides: jest.fn<any>(),
    }));
  }

  const baseStrategy = {
    dailyWarmupLimit: 20,
    incrementPerDay: 2,
    disableSlowRamp: true,
    weekdaysOnly: false,
    readEmulation: true,
    warmCustomTrackingDomain: false,
    openRate: 87,
    replyRate: 87,
    spamProtection: 100,
    markImportant: 36,
  };

  // ─── resolveWarmupConfig ──────────────────────────────────────────────

  describe("resolveWarmupConfig", () => {
    it("should return strategy config when no overrides", async () => {
      setupOverrideMocks();
      const strategyService = require("@/services/warmup-strategy.service");
      strategyService.resolveWarmupStrategy.mockResolvedValue(baseStrategy);

      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue(null);

      const { resolveWarmupConfig } = require("@/services/warmup-overrides.service");
      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result).toEqual(baseStrategy);
    });

    it("should return null when no strategy found", async () => {
      setupOverrideMocks();
      const strategyService = require("@/services/warmup-strategy.service");
      strategyService.resolveWarmupStrategy.mockResolvedValue(null);

      const { resolveWarmupConfig } = require("@/services/warmup-overrides.service");
      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result).toBeNull();
    });

    it("should merge overrides on top of strategy", async () => {
      setupOverrideMocks();
      const strategyService = require("@/services/warmup-strategy.service");
      strategyService.resolveWarmupStrategy.mockResolvedValue(baseStrategy);

      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue({
        warmupDailyLimit: 50,
        warmupIncrementPerDay: null,
        warmupDisableSlowRamp: null,
        warmupWeekdaysOnly: null,
        warmupReadEmulation: null,
        warmupCustomTrackingDomain: null,
        warmupOpenRate: null,
        warmupReplyRate: null,
        warmupSpamProtection: null,
        warmupMarkImportant: null,
        warmupHasOverrides: true,
      });

      const { resolveWarmupConfig } = require("@/services/warmup-overrides.service");
      const result = await resolveWarmupConfig("mb_1", "user_1");

      expect(result!.dailyWarmupLimit).toBe(50);
      // Non-overridden fields come from strategy
      expect(result!.incrementPerDay).toBe(2);
    });
  });

  // ─── persistWarmupOverrides ───────────────────────────────────────────

  describe("persistWarmupOverrides", () => {
    it("should compute diff and persist overrides", async () => {
      setupOverrideMocks();
      const strategyService = require("@/services/warmup-strategy.service");
      strategyService.resolveWarmupStrategy.mockResolvedValue(baseStrategy);

      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.updateMailboxWarmupOverrides.mockResolvedValue(undefined);

      const { persistWarmupOverrides } = require("@/services/warmup-overrides.service");
      await persistWarmupOverrides("mb_1", "user_1", {
        ...baseStrategy,
        dailyWarmupLimit: 50,
      });

      expect(mailboxRepo.updateMailboxWarmupOverrides).toHaveBeenCalledWith(
        "mb_1",
        expect.objectContaining({ warmupDailyLimit: 50 }),
      );
    });

    it("should do nothing when no strategy found", async () => {
      setupOverrideMocks();
      const strategyService = require("@/services/warmup-strategy.service");
      strategyService.resolveWarmupStrategy.mockResolvedValue(null);

      const mailboxRepo = require("@/repositories/mailbox.repository");

      const { persistWarmupOverrides } = require("@/services/warmup-overrides.service");
      await persistWarmupOverrides("mb_1", "user_1", baseStrategy);

      expect(mailboxRepo.updateMailboxWarmupOverrides).not.toHaveBeenCalled();
    });
  });

  // ─── getWarmupOverrides ───────────────────────────────────────────────

  describe("getWarmupOverrides", () => {
    it("should return overrides for mailbox", async () => {
      setupOverrideMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      const overrideData = {
        warmupDailyLimit: 50,
        warmupHasOverrides: true,
      };
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue(overrideData);

      const { getWarmupOverrides } = require("@/services/warmup-overrides.service");
      const result = await getWarmupOverrides("mb_1");

      expect(result).toEqual(overrideData);
    });

    it("should return null when no overrides", async () => {
      setupOverrideMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.findMailboxWarmupOverrides.mockResolvedValue(null);

      const { getWarmupOverrides } = require("@/services/warmup-overrides.service");
      const result = await getWarmupOverrides("mb_1");

      expect(result).toBeNull();
    });
  });

  // ─── clearWarmupOverrides ─────────────────────────────────────────────

  describe("clearWarmupOverrides", () => {
    it("should clear all overrides for mailbox", async () => {
      setupOverrideMocks();
      const mailboxRepo = require("@/repositories/mailbox.repository");
      mailboxRepo.clearMailboxWarmupOverrides.mockResolvedValue(undefined);

      const { clearWarmupOverrides } = require("@/services/warmup-overrides.service");
      await clearWarmupOverrides("mb_1");

      expect(mailboxRepo.clearMailboxWarmupOverrides).toHaveBeenCalledWith("mb_1");
    });
  });
});
