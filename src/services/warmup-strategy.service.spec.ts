/**
 * Warmup Strategy Service Tests — User Flow Step D: Setup Basic Warmup Config
 *
 * Breaking Point Analysis:
 * - warmup-strategy.repository: CRUD + default strategy resolution
 * - sequencer.repository: findSequencerMailboxesBySequencer
 * - sequencer-providers: getProvider
 * - warmup-overrides.service: mergeWarmupConfig
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/warmup-strategy.repository");
jest.mock("@/repositories/sequencer.repository");
jest.mock("@/repositories/tag.repository");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/domain.repository");
jest.mock("@/services/sequencer-providers");
jest.mock("@/services/warmup-overrides.service");
jest.mock("@/services/sequencer-providers/ctd-guard", () => ({
  guardCtdConfig: jest.fn<any>().mockResolvedValue({ success: true, data: null, message: undefined }),
  extractEmailDomain: jest.fn<any>((email: string) => email.split("@")[1] ?? ""),
}));

import {
  listWarmupStrategies,
  addWarmupStrategy,
  editWarmupStrategy,
  removeWarmupStrategy,
  resolveWarmupStrategy,
  toWarmupConfig,
  resolveProviderTagIds,
  getStrategyMailboxLinks,
  pushStrategyToSingleLink,
  pushStrategyToAllMailboxes,
} from "./warmup-strategy.service";

import { buildWarmupStrategy } from "@/test-utils";

const warmupRepo = require("@/repositories/warmup-strategy.repository") as {
  findAllWarmupStrategies: jest.Mock<any>;
  findWarmupStrategyById: jest.Mock<any>;
  findDefaultWarmupStrategy: jest.Mock<any>;
  findDefaultStrategyForCustomer: jest.Mock<any>;
  createWarmupStrategy: jest.Mock<any>;
  updateWarmupStrategy: jest.Mock<any>;
  deleteWarmupStrategy: jest.Mock<any>;
  unsetGlobalDefault: jest.Mock<any>;
  unsetCustomerDefault: jest.Mock<any>;
  findActiveLinksForStrategy: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
};

const domainRepo = require("@/repositories/domain.repository") as {
  findDomainById: jest.Mock<any>;
};

const sequencerProviders = require("@/services/sequencer-providers") as {
  getProvider: jest.Mock<any>;
};

const overridesService = require("@/services/warmup-overrides.service") as {
  mergeWarmupConfig: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("WarmupStrategyService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Strategies ───────────────────────────────────────────────────────

  describe("listWarmupStrategies", () => {
    it("should return all warmup strategies for user", async () => {
      const strategies = [buildWarmupStrategy(), buildWarmupStrategy({ name: "Aggressive" })];
      warmupRepo.findAllWarmupStrategies.mockResolvedValue(strategies);

      const result = await listWarmupStrategies(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });
  });

  // ─── Add Strategy ──────────────────────────────────────────────────────────

  describe("addWarmupStrategy", () => {
    it("should create a global default warmup strategy", async () => {
      warmupRepo.unsetGlobalDefault.mockResolvedValue(undefined);
      warmupRepo.createWarmupStrategy.mockResolvedValue(buildWarmupStrategy());

      const result = await addWarmupStrategy(USER_ID, {
        name: "Default Strategy",
        isDefault: true,
        dailyWarmupLimit: 20,
        incrementPerDay: 2,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetGlobalDefault).toHaveBeenCalledWith(USER_ID);
    });

    it("should create a customer-level strategy", async () => {
      warmupRepo.unsetCustomerDefault.mockResolvedValue(undefined);
      warmupRepo.createWarmupStrategy.mockResolvedValue(buildWarmupStrategy({ customerId: "cust_1" }));

      const result = await addWarmupStrategy(USER_ID, {
        name: "Customer Strategy",
        isDefault: true,
        customerId: "cust_1",
        dailyWarmupLimit: 30,
      });

      expect(result.success).toBe(true);
    });

    it("should create non-default strategy without unsetting others", async () => {
      warmupRepo.createWarmupStrategy.mockResolvedValue(buildWarmupStrategy());

      const result = await addWarmupStrategy(USER_ID, {
        name: "Non-Default",
        isDefault: false,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetGlobalDefault).not.toHaveBeenCalled();
    });
  });

  // ─── Edit Strategy ─────────────────────────────────────────────────────────

  describe("editWarmupStrategy", () => {
    it("should update strategy with valid data", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(buildWarmupStrategy({ id: "ws_1" }));
      warmupRepo.updateWarmupStrategy.mockResolvedValue(undefined);

      const result = await editWarmupStrategy("ws_1", USER_ID, {
        name: "Updated Strategy",
        dailyWarmupLimit: 50,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.updateWarmupStrategy).toHaveBeenCalled();
    });

    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await editWarmupStrategy("nonexistent", USER_ID, { name: "X" });

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });
  });

  // ─── Remove Strategy ───────────────────────────────────────────────────────

  describe("removeWarmupStrategy", () => {
    it("should delete existing strategy", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(buildWarmupStrategy({ id: "ws_1" }));
      warmupRepo.deleteWarmupStrategy.mockResolvedValue(undefined);

      const result = await removeWarmupStrategy("ws_1", USER_ID);

      expect(result.success).toBe(true);
      expect(warmupRepo.deleteWarmupStrategy).toHaveBeenCalledWith("ws_1");
    });

    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await removeWarmupStrategy("nonexistent", USER_ID);

      expect(result.success).toBe(false);
    });
  });

  // ─── toWarmupConfig ────────────────────────────────────────────────────────

  describe("toWarmupConfig", () => {
    it("should convert strategy to provider warmup config format", () => {
      const config = toWarmupConfig({
        dailyWarmupLimit: 25,
        incrementPerDay: 3,
        disableSlowRamp: true,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
      });

      expect(config).toEqual(
        expect.objectContaining({
          dailyWarmupLimit: 25,
          incrementPerDay: 3,
          disableSlowRamp: true,
          weekdaysOnly: false,
          readEmulation: true,
          warmCustomTrackingDomain: false,
          openRate: 87,
          replyRate: 87,
          spamProtection: 100,
          markImportant: 36,
        }),
      );
    });
  });

  // ─── resolveProviderTagIds ─────────────────────────────────────────────────

  describe("resolveProviderTagIds", () => {
    it("should resolve tag IDs for a specific sequencer", () => {
      const tags = [
        {
          label: "Warmup",
          providerIds: [
            { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" },
            { sequencerId: "seq_2", providerName: "INSTANTLY", providerTagId: "pt_2" },
          ],
        },
        {
          label: "Cold",
          providerIds: [
            { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_3" },
          ],
        },
      ];

      const result = resolveProviderTagIds(tags, "seq_1");

      expect(result).toEqual(["pt_1", "pt_3"]);
    });

    it("should fall back to tag labels when no matching sequencer", () => {
      const tags = [
        {
          label: "Warmup",
          providerIds: [
            { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" },
          ],
        },
      ];

      const result = resolveProviderTagIds(tags, "seq_99");

      expect(result).toEqual(["Warmup"]);
    });

    it("should fall back to label when providerIds is undefined", () => {
      const tags = [{ label: "Warmup", providerIds: undefined }];

      const result = resolveProviderTagIds(tags as never, "seq_1");

      expect(result).toEqual(["Warmup"]);
    });
  });

  // ─── resolveWarmupStrategy cascade ───────────────────────────────────────

  describe("resolveWarmupStrategy", () => {
    it("should return null when mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toBeNull();
    });

    it("should return per-mailbox strategy when warmupStrategyId exists", async () => {
      const strategy = buildWarmupStrategy({ id: "ws_1" });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: "ws_1",
        domainId: "dom_1",
        domain: null,
      });
      warmupRepo.findWarmupStrategyById.mockResolvedValue(strategy);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toEqual(strategy);
      expect(warmupRepo.findWarmupStrategyById).toHaveBeenCalledWith("ws_1", USER_ID);
    });

    it("should fall back to global default when no per-mailbox or customer strategy", async () => {
      const globalStrategy = buildWarmupStrategy({ id: "ws_global", name: "Global" });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: null,
      });
      warmupRepo.findDefaultWarmupStrategy.mockResolvedValue(globalStrategy);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toEqual(globalStrategy);
      expect(warmupRepo.findDefaultWarmupStrategy).toHaveBeenCalledWith(USER_ID);
    });

    it("should prefer customer default over global default", async () => {
      const customerStrategy = buildWarmupStrategy({ id: "ws_cust", name: "Customer" });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: true, // truthy to trigger domain lookup
      });
      domainRepo.findDomainById.mockResolvedValue({ customerId: "cust_1" });
      warmupRepo.findDefaultStrategyForCustomer.mockResolvedValue(customerStrategy);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toEqual(customerStrategy);
      expect(warmupRepo.findDefaultStrategyForCustomer).toHaveBeenCalledWith("cust_1", USER_ID);
    });
  });

  // ─── toWarmupConfig with tags ────────────────────────────────────────────

  describe("toWarmupConfig with providerTagIds", () => {
    it("should include warmupTags when providerTagIds are present", () => {
      const config = toWarmupConfig({
        dailyWarmupLimit: 25,
        incrementPerDay: 3,
        disableSlowRamp: true,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
        providerTagIds: ["pt_1", "pt_2"],
      });

      expect(config.warmupTags).toEqual(["pt_1", "pt_2"]);
    });

    it("should have undefined warmupTags when providerTagIds is empty", () => {
      const config = toWarmupConfig({
        dailyWarmupLimit: 25,
        incrementPerDay: 3,
        disableSlowRamp: true,
        weekdaysOnly: false,
        readEmulation: true,
        warmCustomTrackingDomain: false,
        openRate: 87,
        replyRate: 87,
        spamProtection: 100,
        markImportant: 36,
        providerTagIds: [],
      });

      expect(config.warmupTags).toBeUndefined();
    });
  });

  // ─── editWarmupStrategy isDefault scopes ─────────────────────────────────

  describe("editWarmupStrategy isDefault scopes", () => {
    it("should unset customer default when isDefault with explicit customerId", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1", customerId: null }),
      );
      warmupRepo.unsetCustomerDefault.mockResolvedValue(undefined);
      warmupRepo.updateWarmupStrategy.mockResolvedValue(undefined);

      const result = await editWarmupStrategy("ws_1", USER_ID, {
        isDefault: true,
        customerId: "cust_1",
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetCustomerDefault).toHaveBeenCalledWith("cust_1", USER_ID);
      expect(warmupRepo.unsetGlobalDefault).not.toHaveBeenCalled();
    });

    it("should unset global default when isDefault without any customerId", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1", customerId: null }),
      );
      warmupRepo.unsetGlobalDefault.mockResolvedValue(undefined);
      warmupRepo.updateWarmupStrategy.mockResolvedValue(undefined);

      const result = await editWarmupStrategy("ws_1", USER_ID, {
        isDefault: true,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetGlobalDefault).toHaveBeenCalledWith(USER_ID);
      expect(warmupRepo.unsetCustomerDefault).not.toHaveBeenCalled();
    });

    it("should use existing customerId when data.customerId is not provided", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1", customerId: "cust_existing" }),
      );
      warmupRepo.unsetCustomerDefault.mockResolvedValue(undefined);
      warmupRepo.updateWarmupStrategy.mockResolvedValue(undefined);

      const result = await editWarmupStrategy("ws_1", USER_ID, {
        isDefault: true,
      });

      expect(result.success).toBe(true);
      expect(warmupRepo.unsetCustomerDefault).toHaveBeenCalledWith("cust_existing", USER_ID);
    });
  });

  // ─── getStrategyMailboxLinks ───────────────────────────────────────────────

  describe("getStrategyMailboxLinks", () => {
    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await getStrategyMailboxLinks("ws_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if no active mailboxes", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1" }),
      );
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([]);

      const result = await getStrategyMailboxLinks("ws_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("No active mailboxes");
    });

    it("should return mapped links on success", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1" }),
      );
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        { id: "link_1", mailbox: { emailAddress: "a@test.com" }, sequencer: { type: "INSTANTLY" } },
      ]);

      const result = await getStrategyMailboxLinks("ws_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual([
        { linkId: "link_1", emailAddress: "a@test.com", sequencerType: "INSTANTLY" },
      ]);
    });
  });

  // ─── pushStrategyToSingleLink ──────────────────────────────────────────────

  describe("pushStrategyToSingleLink", () => {
    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await pushStrategyToSingleLink("ws_1", "link_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if link not found in active links", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1" }),
      );
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([]);

      const result = await pushStrategyToSingleLink("ws_1", "link_missing", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found or not active");
    });

    it("should push config to provider on success", async () => {
      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: true }),
      };
      warmupRepo.findWarmupStrategyById.mockResolvedValue({
        ...buildWarmupStrategy({ id: "ws_1" }),
        tags: [],
      });
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "link_1",
          providerAccountId: "a@test.com",
          mailbox: { emailAddress: "a@test.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);
      sequencerProviders.getProvider.mockReturnValue(mockProvider);
      overridesService.mergeWarmupConfig.mockReturnValue(buildWarmupStrategy());

      const result = await pushStrategyToSingleLink("ws_1", "link_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.updateWarmupSettings).toHaveBeenCalledTimes(1);
    });
  });

  // ─── pushStrategyToAllMailboxes ────────────────────────────────────────────

  describe("pushStrategyToAllMailboxes", () => {
    it("should fail if strategy not found", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(null);

      const result = await pushStrategyToAllMailboxes("ws_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("not found");
    });

    it("should fail if no active links", async () => {
      warmupRepo.findWarmupStrategyById.mockResolvedValue(
        buildWarmupStrategy({ id: "ws_1" }),
      );
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([]);

      const result = await pushStrategyToAllMailboxes("ws_1", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toContain("No active mailboxes");
    });

    it("should push to all links and report updated/failed counts", async () => {
      const mockProvider = {
        updateWarmupSettings: jest.fn<any>()
          .mockResolvedValueOnce({ success: true })
          .mockResolvedValueOnce({ success: false, error: "fail" }),
      };
      warmupRepo.findWarmupStrategyById.mockResolvedValue({
        ...buildWarmupStrategy({ id: "ws_1" }),
        tags: [],
      });
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "link_1",
          providerAccountId: "a@test.com",
          mailbox: { emailAddress: "a@test.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
        {
          id: "link_2",
          providerAccountId: null,
          mailbox: { emailAddress: "b@test.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);
      sequencerProviders.getProvider.mockReturnValue(mockProvider);
      overridesService.mergeWarmupConfig.mockReturnValue(buildWarmupStrategy());

      const result = await pushStrategyToAllMailboxes("ws_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual({ updated: 1, failed: 1 });
    });

    it("should use ctdGuard.data when non-null in pushStrategyToAllMailboxes", async () => {
      const ctdGuard = require("@/services/sequencer-providers/ctd-guard") as {
        guardCtdConfig: jest.Mock<any>;
      };
      const ctdConfig = { warmCustomTrackingDomain: true, ctdDomain: "track.test.com" };
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: ctdConfig });

      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: true }),
      };
      warmupRepo.findWarmupStrategyById.mockResolvedValue({
        ...buildWarmupStrategy({ id: "ws_1" }),
        tags: [],
      });
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "link_1",
          providerAccountId: "a@test.com",
          mailbox: { emailAddress: "a@test.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);
      sequencerProviders.getProvider.mockReturnValue(mockProvider);
      overridesService.mergeWarmupConfig.mockReturnValue(buildWarmupStrategy());

      const result = await pushStrategyToAllMailboxes("ws_1", USER_ID);

      expect(result.success).toBe(true);
      expect(mockProvider.updateWarmupSettings).toHaveBeenCalledWith("key", "a@test.com", ctdConfig);
    });
  });

  // ─── resolveWarmupStrategy — additional branch coverage ──────────────

  describe("resolveWarmupStrategy — branch coverage", () => {
    it("should fall back to global default when domain lookup returns null customerId", async () => {
      const globalStrategy = buildWarmupStrategy({ id: "ws_global" });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: true, // truthy to trigger domain lookup
      });
      domainRepo.findDomainById.mockResolvedValue({ customerId: null });
      warmupRepo.findDefaultWarmupStrategy.mockResolvedValue(globalStrategy);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toEqual(globalStrategy);
      expect(warmupRepo.findDefaultStrategyForCustomer).not.toHaveBeenCalled();
    });

    it("should handle findDomainById returning null (?.customerId short-circuits)", async () => {
      const globalStrategy = buildWarmupStrategy({ id: "ws_global" });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: true,
      });
      domainRepo.findDomainById.mockResolvedValue(null);
      warmupRepo.findDefaultWarmupStrategy.mockResolvedValue(globalStrategy);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toEqual(globalStrategy);
      expect(warmupRepo.findDefaultStrategyForCustomer).not.toHaveBeenCalled();
    });

    it("should fall back to global when customer strategy returns null", async () => {
      const globalStrategy = buildWarmupStrategy({ id: "ws_global" });
      mailboxRepo.findMailboxById.mockResolvedValue({
        id: "mb_1",
        warmupStrategyId: null,
        domainId: "dom_1",
        domain: true,
      });
      domainRepo.findDomainById.mockResolvedValue({ customerId: "cust_1" });
      warmupRepo.findDefaultStrategyForCustomer.mockResolvedValue(null);
      warmupRepo.findDefaultWarmupStrategy.mockResolvedValue(globalStrategy);

      const result = await resolveWarmupStrategy("mb_1", USER_ID);

      expect(result).toEqual(globalStrategy);
    });
  });

  // ─── pushStrategyToSingleLink — additional branch coverage ───────────

  describe("pushStrategyToSingleLink — branch coverage", () => {
    it("should use ctdGuard.data when non-null instead of warmupConfig", async () => {
      const ctdGuard = require("@/services/sequencer-providers/ctd-guard") as {
        guardCtdConfig: jest.Mock<any>;
      };
      const ctdConfig = { warmCustomTrackingDomain: true, ctdDomain: "track.test.com" };
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: ctdConfig, message: "CTD enforced" });

      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: true, message: "Updated" }),
      };
      warmupRepo.findWarmupStrategyById.mockResolvedValue({
        ...buildWarmupStrategy({ id: "ws_1" }),
        tags: [],
      });
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "link_1",
          providerAccountId: null,
          mailbox: { emailAddress: "a@test.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);
      sequencerProviders.getProvider.mockReturnValue(mockProvider);
      overridesService.mergeWarmupConfig.mockReturnValue(buildWarmupStrategy());

      const result = await pushStrategyToSingleLink("ws_1", "link_1", USER_ID);

      expect(result.success).toBe(true);
      // ctdGuard.data was non-null, so provider should receive ctdConfig
      expect(mockProvider.updateWarmupSettings).toHaveBeenCalledWith(
        "key",
        "a@test.com", // falls back to emailAddress since providerAccountId is null
        ctdConfig,
      );
      // Both messages present → joined with " → "
      expect(result.message).toBe("CTD enforced → Updated");
    });

    it("should return undefined message when both ctdGuard.message and result.message are falsy", async () => {
      const ctdGuard = require("@/services/sequencer-providers/ctd-guard") as {
        guardCtdConfig: jest.Mock<any>;
      };
      ctdGuard.guardCtdConfig.mockResolvedValue({ success: true, data: null, message: undefined });

      const mockProvider = {
        updateWarmupSettings: jest.fn<any>().mockResolvedValue({ success: true }),
      };
      warmupRepo.findWarmupStrategyById.mockResolvedValue({
        ...buildWarmupStrategy({ id: "ws_1" }),
        tags: [],
      });
      warmupRepo.findActiveLinksForStrategy.mockResolvedValue([
        {
          id: "link_1",
          providerAccountId: "a@test.com",
          mailbox: { emailAddress: "a@test.com" },
          sequencer: { id: "seq_1", type: "INSTANTLY", apiKey: "key" },
        },
      ]);
      sequencerProviders.getProvider.mockReturnValue(mockProvider);
      overridesService.mergeWarmupConfig.mockReturnValue(buildWarmupStrategy());

      const result = await pushStrategyToSingleLink("ws_1", "link_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.message).toBeUndefined();
    });
  });
});
