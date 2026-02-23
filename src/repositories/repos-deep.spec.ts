/**
 * Deep Repository Tests — covers untested methods/branches across all repositories
 *
 * Targets methods NOT covered by individual .spec.ts files:
 * - domain: findDomainsByCustomerId, countDomainsByStatus, findDomainsPaginated,
 *   countDomainsByNsStatusGroup, countDomainsByDnsStatusGroup, findResumableDomains
 * - admin: findMailboxesWithActiveNs, findAdminMailboxesPaginated, countAdminMailboxesByStatus,
 *   findAdminDomainsForFilter, updateMailboxPasswordAdmin, toggleMailboxIsAdmin, hardDeleteMailbox
 * - mailbox: findMailboxesByDomainId, findMailboxesByProfileId, countMailboxesByProvider,
 *   findMailboxesPaginated, countMailboxesByStatusGroup, findDomainsForMailboxFilter
 * - onboarding: updateGeoData, updateExperienceDuration, updateExpectedReplyRates,
 *   updateReferralSources, updateMonthlyBudget, updatePhoneSettings, updateWhatsappSettings,
 *   markPhoneVerifiedSettings
 * - virtual-profile: findVirtualProfilesByCustomerId, findProfilesPaginated, countProfilesByGenderGroup
 * - health: createManyHealthSnapshots (chunk path), bulkUpdateMailboxHealthFields,
 *   bulkUpdateDomainHealthFields, findLatestSnapshots, findDegradedMailboxes (no userId),
 *   findHealthSnapshots (no filters), getHealthSummary (no userId)
 * - sequencer: findSequencersByCustomerId, findGlobalSequencers, findActiveSequencersForCustomer,
 *   findSequencerMailboxesBySequencer, updateSequencerMailboxHealth,
 *   findSequencerMailboxByProviderAccountId, findSequencerByTypeAndApiKey
 * - customer: findCustomersPaginated, countCustomersByStatusGroup
 * - booking: updateBooking, findBookingsByUser (with status filter)
 * - warmup-strategy: findWarmupStrategiesByCustomerId, findDefaultStrategyForCustomer,
 *   unsetCustomerDefault, findActiveLinksForStrategy (customer default, global default branches)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

/* ── Prisma mock ─────────────────────────────────────────────────────────── */

const mockPrisma = {
  domain: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
  mailbox: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    updateMany: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
  customer: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    updateMany: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
  sequencer: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
  sequencerMailbox: {
    findFirst: jest.fn<any>(),
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
  },
  virtualProfile: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
  userOnboarding: {
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    upsert: jest.fn<any>(),
  },
  mailboxHealthSnapshot: {
    create: jest.fn<any>(),
    createMany: jest.fn<any>(),
    findMany: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
  },
  warmupStrategy: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
    updateMany: jest.fn<any>(),
  },
  booking: {
    create: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findMany: jest.fn<any>(),
    update: jest.fn<any>(),
    count: jest.fn<any>(),
  },
  bookingAttendee: {
    deleteMany: jest.fn<any>(),
    createMany: jest.fn<any>(),
  },
  $queryRaw: jest.fn<any>(),
  $queryRawUnsafe: jest.fn<any>(),
  $executeRaw: jest.fn<any>(),
  $executeRawUnsafe: jest.fn<any>(),
  $transaction: jest.fn<any>((fn: (tx: unknown) => unknown) =>
    typeof fn === "function" ? fn(mockPrisma) : Promise.resolve([]),
  ),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

/* ── Imports ─────────────────────────────────────────────────────────────── */

// Domain
import {
  findDomainsByCustomerId,
  countDomainsByStatus,
  findDomainsPaginated,
  countDomainsByNsStatusGroup,
  countDomainsByDnsStatusGroup,
  findResumableDomains,
} from "./domain.repository";

// Admin
import {
  findMailboxesWithActiveNs,
  findAdminMailboxesPaginated,
  countAdminMailboxesByStatus,
  findAdminDomainsForFilter,
  updateMailboxPasswordAdmin,
  toggleMailboxIsAdmin,
  hardDeleteMailbox,
} from "./admin.repository";

// Mailbox
import {
  findMailboxesByDomainId,
  findMailboxesByProfileId,
  countMailboxesByProvider,
  findMailboxesPaginated,
  countMailboxesByStatusGroup,
  findDomainsForMailboxFilter,
} from "./mailbox.repository";

// Onboarding
import {
  updateGeoData,
  updateExperienceDuration,
  updateExpectedReplyRates,
  updateReferralSources,
  updateMonthlyBudget,
  updatePhoneSettings,
  updateWhatsappSettings,
  markPhoneVerifiedSettings,
} from "./onboarding.repository";

// Virtual Profile
import {
  findVirtualProfilesByCustomerId,
  findProfilesPaginated,
  countProfilesByGenderGroup,
} from "./virtual-profile.repository";

// Health
import {
  createManyHealthSnapshots,
  bulkUpdateMailboxHealthFields,
  bulkUpdateDomainHealthFields,
  findLatestSnapshots,
  findDegradedMailboxes,
  findDegradedDomains,
  findHealthSnapshots,
  getHealthSummary,
} from "./health.repository";

// Sequencer
import {
  findSequencersByCustomerId,
  findGlobalSequencers,
  findActiveSequencersForCustomer,
  findSequencerMailboxesBySequencer,
  updateSequencerMailboxHealth,
  findSequencerMailboxByProviderAccountId,
  findSequencerByTypeAndApiKey,
} from "./sequencer.repository";

// Customer
import {
  findCustomersPaginated,
  countCustomersByStatusGroup,
} from "./customer.repository";

// Booking
import {
  updateBooking,
  findBookingsByUser,
} from "./booking.repository";

// Warmup Strategy
import {
  findWarmupStrategiesByCustomerId,
  findDefaultStrategyForCustomer,
  unsetCustomerDefault,
  findActiveLinksForStrategy,
} from "./warmup-strategy.repository";

/* ── Setup ───────────────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
});

/* ═══════════════════════════════════════════════════════════════════════════
   DOMAIN REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("DomainRepository (deep)", () => {
  describe("findDomainsByCustomerId", () => {
    it("should return domains for a specific customer with user scope", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1", customerId: "c1" }]);
      const result = await findDomainsByCustomerId("c1", "user_1");
      expect(result).toHaveLength(1);
      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ customerId: "c1" }),
        }),
      );
    });

    it("should return empty array when customer has no domains", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      const result = await findDomainsByCustomerId("c1", "user_1");
      expect(result).toEqual([]);
    });
  });

  describe("countDomainsByStatus", () => {
    it("should count domains by DNS status for user", async () => {
      mockPrisma.domain.count.mockResolvedValue(5);
      const result = await countDomainsByStatus("user_1", "VERIFIED");
      expect(result).toBe(5);
    });

    it("should return 0 when no domains match status", async () => {
      mockPrisma.domain.count.mockResolvedValue(0);
      const result = await countDomainsByStatus("user_1", "PENDING");
      expect(result).toBe(0);
    });
  });

  describe("findDomainsPaginated", () => {
    it("should return paginated results with defaults", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([{ id: "d1" }]);
      mockPrisma.domain.count.mockResolvedValue(1);

      const result = await findDomainsPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should apply NS status filter", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({
        userId: "user_1",
        nsStatuses: ["ACTIVE", "NS_ASSIGNED"],
      });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            nameserverStatus: { in: ["ACTIVE", "NS_ASSIGNED"] },
          }),
        }),
      );
    });

    it("should apply DNS status filter", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({
        userId: "user_1",
        dnsStatuses: ["VERIFIED"],
      });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            dnsStatus: { in: ["VERIFIED"] },
          }),
        }),
      );
    });

    it("should apply search filter with OR clause", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({ userId: "user_1", search: "test" });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply customer filter", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({ userId: "user_1", customerId: "c1" });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ customerId: "c1" }),
        }),
      );
    });

    it("should apply SPF/DKIM/DMARC filters", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      await findDomainsPaginated({
        userId: "user_1",
        spfConfigured: true,
        dkimConfigured: false,
        dmarcConfigured: true,
      });

      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            spfConfigured: true,
            dkimConfigured: false,
            dmarcConfigured: true,
          }),
        }),
      );
    });

    it("should calculate correct skip for page 3", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(100);

      const result = await findDomainsPaginated({ userId: "user_1", page: 3 });

      expect(result.page).toBe(3);
      expect(mockPrisma.domain.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 40 }),
      );
    });

    it("should clamp page to minimum of 1", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([]);
      mockPrisma.domain.count.mockResolvedValue(0);

      const result = await findDomainsPaginated({ userId: "user_1", page: -5 });

      expect(result.page).toBe(1);
    });
  });

  describe("countDomainsByNsStatusGroup", () => {
    it("should return counts grouped by NS status", async () => {
      mockPrisma.domain.groupBy.mockResolvedValue([
        { nameserverStatus: "ACTIVE", _count: { nameserverStatus: 10 } },
        { nameserverStatus: "NS_ASSIGNED", _count: { nameserverStatus: 3 } },
      ]);

      const result = await countDomainsByNsStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ ACTIVE: 10, NS_ASSIGNED: 3 });
    });

    it("should return empty object when no domains", async () => {
      mockPrisma.domain.groupBy.mockResolvedValue([]);

      const result = await countDomainsByNsStatusGroup({ userId: "user_1" });

      expect(result).toEqual({});
    });
  });

  describe("countDomainsByDnsStatusGroup", () => {
    it("should return counts grouped by DNS status", async () => {
      mockPrisma.domain.groupBy.mockResolvedValue([
        { dnsStatus: "VERIFIED", _count: { dnsStatus: 8 } },
        { dnsStatus: "PENDING", _count: { dnsStatus: 2 } },
      ]);

      const result = await countDomainsByDnsStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ VERIFIED: 8, PENDING: 2 });
    });
  });

  describe("findResumableDomains", () => {
    it("should return NS_ASSIGNED domains with nameservers", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "example.com", assignedNameservers: ["ns1.cf.com"] },
      ]);

      const result = await findResumableDomains("user_1");

      expect(result).toHaveLength(1);
      expect(result[0].assignedNameservers).toEqual(["ns1.cf.com"]);
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   ADMIN REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("AdminRepository (deep)", () => {
  describe("findMailboxesWithActiveNs", () => {
    it("should return mailboxes with active NS domains", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);

      const result = await findMailboxesWithActiveNs();

      expect(result).toHaveLength(1);
    });

    it("should apply status filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ statuses: ["ACTIVE"] });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ["ACTIVE"] },
          }),
        }),
      );
    });

    it("should apply provider filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ providers: ["GSUITE"] });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            provider: { in: ["GSUITE"] },
          }),
        }),
      );
    });

    it("should apply confirmed filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ confirmed: true });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            adminConfirmed: true,
          }),
        }),
      );
    });

    it("should apply isAdmin filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ isAdmin: false });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isAdmin: false,
          }),
        }),
      );
    });

    it("should apply search filter with OR clause", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ search: "test@" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply domainId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      await findMailboxesWithActiveNs({ domainId: "d1" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            domainId: "d1",
          }),
        }),
      );
    });
  });

  describe("findAdminMailboxesPaginated", () => {
    it("should return paginated admin mailboxes", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);
      mockPrisma.mailbox.count.mockResolvedValue(1);

      const result = await findAdminMailboxesPaginated({});

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should calculate skip for page 2", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(50);

      const result = await findAdminMailboxesPaginated({ page: 2 });

      expect(result.page).toBe(2);
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20 }),
      );
    });

    it("should clamp page to minimum of 1", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      const result = await findAdminMailboxesPaginated({ page: 0 });

      expect(result.page).toBe(1);
    });
  });

  describe("countAdminMailboxesByStatus", () => {
    it("should return counts grouped by status", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { status: 15 } },
        { status: "PENDING", _count: { status: 3 } },
      ]);

      const result = await countAdminMailboxesByStatus({});

      expect(result).toEqual({ ACTIVE: 15, PENDING: 3 });
    });

    it("should return empty record when no mailboxes", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([]);

      const result = await countAdminMailboxesByStatus({});

      expect(result).toEqual({});
    });
  });

  describe("findAdminDomainsForFilter", () => {
    it("should return domains with active NS", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "active.com" },
      ]);

      const result = await findAdminDomainsForFilter();

      expect(result).toHaveLength(1);
    });
  });

  describe("updateMailboxPasswordAdmin", () => {
    it("should update mailbox password", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", password: "new-pass" });

      await updateMailboxPasswordAdmin("mb1", "new-pass");

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { password: "new-pass" },
      });
    });
  });

  describe("toggleMailboxIsAdmin", () => {
    it("should set isAdmin to true", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", isAdmin: true });

      await toggleMailboxIsAdmin("mb1", true);

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { isAdmin: true },
      });
    });

    it("should set isAdmin to false", async () => {
      mockPrisma.mailbox.update.mockResolvedValue({ id: "mb1", isAdmin: false });

      await toggleMailboxIsAdmin("mb1", false);

      expect(mockPrisma.mailbox.update).toHaveBeenCalledWith({
        where: { id: "mb1" },
        data: { isAdmin: false },
      });
    });
  });

  describe("hardDeleteMailbox", () => {
    it("should permanently delete mailbox", async () => {
      mockPrisma.mailbox.delete.mockResolvedValue({ id: "mb1" });

      await hardDeleteMailbox("mb1");

      expect(mockPrisma.mailbox.delete).toHaveBeenCalledWith({
        where: { id: "mb1" },
      });
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   MAILBOX REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("MailboxRepository (deep)", () => {
  describe("findMailboxesByDomainId", () => {
    it("should return mailboxes for a domain with user scope", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1", domainId: "d1" }]);

      const result = await findMailboxesByDomainId("d1", "user_1");

      expect(result).toHaveLength(1);
    });

    it("should return empty array when no mailboxes in domain", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);

      const result = await findMailboxesByDomainId("d1", "user_1");

      expect(result).toEqual([]);
    });
  });

  describe("findMailboxesByProfileId", () => {
    it("should return mailboxes for a virtual profile", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);

      const result = await findMailboxesByProfileId("vp1", "user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ virtualProfileId: "vp1" }),
        }),
      );
    });
  });

  describe("countMailboxesByProvider", () => {
    it("should count mailboxes by provider type", async () => {
      mockPrisma.mailbox.count.mockResolvedValue(12);

      const result = await countMailboxesByProvider("user_1", "GSUITE");

      expect(result).toBe(12);
    });
  });

  describe("findMailboxesPaginated", () => {
    it("should return paginated results", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb1" }]);
      mockPrisma.mailbox.count.mockResolvedValue(1);

      const result = await findMailboxesPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should apply status filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({
        userId: "user_1",
        statuses: ["ACTIVE", "SUSPENDED"],
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ["ACTIVE", "SUSPENDED"] },
          }),
        }),
      );
    });

    it("should apply provider filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({
        userId: "user_1",
        providers: ["GSUITE"],
      });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            provider: { in: ["GSUITE"] },
          }),
        }),
      );
    });

    it("should apply search filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", search: "test" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply domainId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", domainId: "d1" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ domainId: "d1" }),
        }),
      );
    });

    it("should apply virtualProfileId filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", virtualProfileId: "vp1" });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ virtualProfileId: "vp1" }),
        }),
      );
    });

    it("should apply isAdmin filter", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      await findMailboxesPaginated({ userId: "user_1", isAdmin: true });

      expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ isAdmin: true }),
        }),
      );
    });

    it("should clamp page to minimum of 1", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([]);
      mockPrisma.mailbox.count.mockResolvedValue(0);

      const result = await findMailboxesPaginated({ userId: "user_1", page: -2 });

      expect(result.page).toBe(1);
    });
  });

  describe("countMailboxesByStatusGroup", () => {
    it("should return counts grouped by status", async () => {
      mockPrisma.mailbox.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { status: 30 } },
        { status: "PENDING", _count: { status: 5 } },
      ]);

      const result = await countMailboxesByStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ ACTIVE: 30, PENDING: 5 });
    });
  });

  describe("findDomainsForMailboxFilter", () => {
    it("should return user domains for filter combobox", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", name: "example.com" },
      ]);

      const result = await findDomainsForMailboxFilter("user_1");

      expect(result).toHaveLength(1);
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   ONBOARDING REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("OnboardingRepository (deep)", () => {
  describe("updateGeoData", () => {
    it("should upsert geo data", async () => {
      mockPrisma.userOnboarding.upsert.mockResolvedValue({ id: "ob1", country: "US" });

      await updateGeoData("user_1", {
        country: "US",
        state: "CA",
        city: "SF",
        timezone: "America/Los_Angeles",
        ip: "1.2.3.4",
      });

      expect(mockPrisma.userOnboarding.upsert).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user_1" },
        }),
      );
    });
  });

  describe("updateExperienceDuration", () => {
    it("should save enum experience duration", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExperienceDuration("user_1", "LESS_THAN_6_MONTHS");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            experienceDuration: "LESS_THAN_6_MONTHS",
            currentStep: "EXPECTED_REPLY_RATE",
          }),
        }),
      );
    });

    it("should handle 'other' as non-enum value", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExperienceDuration("user_1", "other", "custom text");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            experienceDuration: null,
            otherExperienceDuration: "custom text",
          }),
        }),
      );
    });
  });

  describe("updateExpectedReplyRates", () => {
    it("should save reply rates array", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExpectedReplyRates("user_1", ["1-3%", "3-5%"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            expectedReplyRates: ["1-3%", "3-5%"],
            currentStep: "REFERRAL_SOURCE",
          }),
        }),
      );
    });

    it("should save other text when provided", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateExpectedReplyRates("user_1", ["OTHER"], "custom rate");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            otherExpectedReplyRate: "custom rate",
          }),
        }),
      );
    });
  });

  describe("updateReferralSources", () => {
    it("should save referral sources", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateReferralSources("user_1", ["GOOGLE", "FRIEND"]);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            referralSources: ["GOOGLE", "FRIEND"],
            currentStep: "MONTHLY_BUDGET",
          }),
        }),
      );
    });
  });

  describe("updateMonthlyBudget", () => {
    it("should save enum budget", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMonthlyBudget("user_1", "UNDER_500");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            monthlyBudget: "UNDER_500",
            currentStep: "GOALS",
          }),
        }),
      );
    });

    it("should set null for 'other' value", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateMonthlyBudget("user_1", "other", "custom budget");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            monthlyBudget: null,
            otherMonthlyBudget: "custom budget",
          }),
        }),
      );
    });
  });

  describe("updatePhoneSettings", () => {
    it("should update phone settings without step change", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updatePhoneSettings("user_1", {
        phone: "+1555123456",
        phoneVerified: false,
      });

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            phone: "+1555123456",
            phoneVerified: false,
            phoneOtp: null,
            phoneOtpExpiresAt: null,
          }),
        }),
      );
    });
  });

  describe("updateWhatsappSettings", () => {
    it("should toggle whatsapp consent", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await updateWhatsappSettings("user_1", true);

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: { whatsappConsent: true },
        }),
      );
    });
  });

  describe("markPhoneVerifiedSettings", () => {
    it("should mark phone verified without step advancement", async () => {
      mockPrisma.userOnboarding.update.mockResolvedValue({ id: "ob1" });

      await markPhoneVerifiedSettings("user_1");

      expect(mockPrisma.userOnboarding.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            phoneVerified: true,
            phoneOtp: null,
            phoneOtpExpiresAt: null,
          }),
        }),
      );
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   VIRTUAL PROFILE REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("VirtualProfileRepository (deep)", () => {
  describe("findVirtualProfilesByCustomerId", () => {
    it("should return profiles for customer with user scope", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([{ id: "vp1" }]);

      const result = await findVirtualProfilesByCustomerId("c1", "user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.virtualProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            customerId: "c1",
            customer: { userId: "user_1" },
          }),
        }),
      );
    });
  });

  describe("findProfilesPaginated", () => {
    it("should return paginated profiles", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([{ id: "vp1" }]);
      mockPrisma.virtualProfile.count.mockResolvedValue(1);

      const result = await findProfilesPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should apply gender filter", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([]);
      mockPrisma.virtualProfile.count.mockResolvedValue(0);

      await findProfilesPaginated({ userId: "user_1", genders: ["MALE"] });

      expect(mockPrisma.virtualProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            gender: { in: ["MALE"] },
          }),
        }),
      );
    });

    it("should apply age range filter", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([]);
      mockPrisma.virtualProfile.count.mockResolvedValue(0);

      await findProfilesPaginated({ userId: "user_1", minAge: 25, maxAge: 40 });

      expect(mockPrisma.virtualProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            age: { gte: 25, lte: 40 },
          }),
        }),
      );
    });

    it("should apply search filter", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([]);
      mockPrisma.virtualProfile.count.mockResolvedValue(0);

      await findProfilesPaginated({ userId: "user_1", search: "John" });

      expect(mockPrisma.virtualProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should apply customerId filter", async () => {
      mockPrisma.virtualProfile.findMany.mockResolvedValue([]);
      mockPrisma.virtualProfile.count.mockResolvedValue(0);

      await findProfilesPaginated({ userId: "user_1", customerId: "c1" });

      expect(mockPrisma.virtualProfile.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ customerId: "c1" }),
        }),
      );
    });
  });

  describe("countProfilesByGenderGroup", () => {
    it("should return counts grouped by gender", async () => {
      mockPrisma.virtualProfile.groupBy.mockResolvedValue([
        { gender: "MALE", _count: { gender: 10 } },
        { gender: "FEMALE", _count: { gender: 8 } },
      ]);

      const result = await countProfilesByGenderGroup({ userId: "user_1" });

      expect(result).toEqual({ MALE: 10, FEMALE: 8 });
    });

    it("should skip null gender entries", async () => {
      mockPrisma.virtualProfile.groupBy.mockResolvedValue([
        { gender: null, _count: { gender: 3 } },
        { gender: "MALE", _count: { gender: 5 } },
      ]);

      const result = await countProfilesByGenderGroup({ userId: "user_1" });

      expect(result).toEqual({ MALE: 5 });
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   HEALTH REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("HealthRepository (deep)", () => {
  describe("createManyHealthSnapshots — empty input", () => {
    it("should return count 0 for empty array", async () => {
      const result = await createManyHealthSnapshots([]);

      expect(result.count).toBe(0);
      expect(mockPrisma.mailboxHealthSnapshot.createMany).not.toHaveBeenCalled();
    });
  });

  describe("createManyHealthSnapshots — chunking", () => {
    it("should chunk large datasets", async () => {
      mockPrisma.mailboxHealthSnapshot.createMany.mockResolvedValue({ count: 2000 });

      const data = Array.from({ length: 4500 }, (_, i) => ({
        mailboxId: `mb_${i}`,
        healthScore: 0.9,
        inboxRate: 0.9,
        spamRate: 0.1,
        sent: 50,
        landedInbox: 45,
        landedSpam: 5,
        replied: 0,
        isDegraded: false,
      }));

      const result = await createManyHealthSnapshots(data);

      // 4500 / 2000 = 3 chunks (2000 + 2000 + 500)
      expect(mockPrisma.mailboxHealthSnapshot.createMany).toHaveBeenCalledTimes(3);
      expect(result.count).toBe(6000); // 3 * 2000 mocked count
    });
  });

  describe("bulkUpdateMailboxHealthFields", () => {
    it("should skip when updates array is empty", async () => {
      await bulkUpdateMailboxHealthFields([]);

      expect(mockPrisma.$executeRaw).not.toHaveBeenCalled();
    });

    it("should execute raw SQL for non-empty updates", async () => {
      mockPrisma.$executeRaw.mockResolvedValue(2);

      await bulkUpdateMailboxHealthFields([
        {
          mailboxId: "mb1",
          healthScore: 0.85,
          isDegraded: false,
          lastHealthCheck: new Date(),
        },
        {
          mailboxId: "mb2",
          healthScore: 0.3,
          isDegraded: true,
          lastHealthCheck: new Date(),
          degradedAt: new Date(),
        },
      ]);

      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });
  });

  describe("bulkUpdateDomainHealthFields", () => {
    it("should skip when updates array is empty", async () => {
      await bulkUpdateDomainHealthFields([]);

      expect(mockPrisma.$executeRaw).not.toHaveBeenCalled();
    });

    it("should execute raw SQL for non-empty updates", async () => {
      mockPrisma.$executeRaw.mockResolvedValue(1);

      await bulkUpdateDomainHealthFields([
        {
          domainId: "d1",
          isDegraded: true,
          degradedMailboxCount: 3,
          totalActiveMailboxCount: 10,
        },
      ]);

      expect(mockPrisma.$executeRaw).toHaveBeenCalled();
    });
  });

  describe("findLatestSnapshots", () => {
    it("should return empty array for empty mailboxIds", async () => {
      const result = await findLatestSnapshots([]);

      expect(result).toEqual([]);
      expect(mockPrisma.$queryRaw).not.toHaveBeenCalled();
    });

    it("should use raw query for non-empty mailboxIds", async () => {
      mockPrisma.$queryRaw.mockResolvedValue([
        { id: "hs1", mailboxId: "mb1", healthScore: 0.9 },
      ]);

      const result = await findLatestSnapshots(["mb1"]);

      expect(result).toHaveLength(1);
      expect(mockPrisma.$queryRaw).toHaveBeenCalled();
    });
  });

  describe("findDegradedMailboxes — no userId", () => {
    it("should query all degraded mailboxes globally", async () => {
      mockPrisma.mailbox.findMany.mockResolvedValue([
        { id: "mb1", isDegraded: true },
      ]);

      const result = await findDegradedMailboxes();

      expect(result).toHaveLength(1);
    });
  });

  describe("findDegradedDomains — no userId", () => {
    it("should query all degraded domains globally", async () => {
      mockPrisma.domain.findMany.mockResolvedValue([
        { id: "d1", isDegraded: true },
      ]);

      const result = await findDegradedDomains();

      expect(result).toHaveLength(1);
    });
  });

  describe("findHealthSnapshots — no filters", () => {
    it("should return snapshots without date filter", async () => {
      mockPrisma.mailboxHealthSnapshot.findMany.mockResolvedValue([
        { id: "hs1" },
        { id: "hs2" },
      ]);

      const result = await findHealthSnapshots("mb1");

      expect(result).toHaveLength(2);
    });
  });

  describe("getHealthSummary — no userId", () => {
    it("should return global health summary", async () => {
      mockPrisma.mailbox.count
        .mockResolvedValueOnce(200)
        .mockResolvedValueOnce(10)
        .mockResolvedValueOnce(190);
      mockPrisma.domain.count.mockResolvedValue(5);

      const result = await getHealthSummary();

      expect(result.totalActive).toBe(200);
      expect(result.totalDegraded).toBe(10);
      expect(result.totalHealthy).toBe(190);
      expect(result.degradedDomains).toBe(5);
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   SEQUENCER REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("SequencerRepository (deep)", () => {
  describe("findSequencersByCustomerId", () => {
    it("should return sequencers for customer with user scope", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1" }]);

      const result = await findSequencersByCustomerId("c1", "user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.sequencer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            customerId: "c1",
            userId: "user_1",
          }),
        }),
      );
    });
  });

  describe("findGlobalSequencers", () => {
    it("should return only active global sequencers", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([
        { id: "seq1", isGlobal: true, status: "ACTIVE" },
      ]);

      const result = await findGlobalSequencers("user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.sequencer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            isGlobal: true,
            status: "ACTIVE",
          }),
        }),
      );
    });
  });

  describe("findActiveSequencersForCustomer", () => {
    it("should return active sequencers for customer", async () => {
      mockPrisma.sequencer.findMany.mockResolvedValue([{ id: "seq1" }]);

      const result = await findActiveSequencersForCustomer("c1", "user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.sequencer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            customerId: "c1",
            status: "ACTIVE",
          }),
        }),
      );
    });
  });

  describe("findSequencerMailboxesBySequencer", () => {
    it("should return all connections for a sequencer", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([
        { id: "sm1", mailbox: { emailAddress: "a@b.com" } },
      ]);

      const result = await findSequencerMailboxesBySequencer("seq1");

      expect(result).toHaveLength(1);
    });
  });

  describe("updateSequencerMailboxHealth", () => {
    it("should update health status and reason", async () => {
      mockPrisma.sequencerMailbox.update.mockResolvedValue({
        id: "sm1",
        healthStatus: "UNHEALTHY",
      });

      await updateSequencerMailboxHealth(
        "sm1",
        "UNHEALTHY",
        "Low inbox rate",
      );

      expect(mockPrisma.sequencerMailbox.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            healthStatus: "UNHEALTHY",
            healthReason: "Low inbox rate",
          }),
        }),
      );
    });

    it("should handle null reason", async () => {
      mockPrisma.sequencerMailbox.update.mockResolvedValue({ id: "sm1" });

      await updateSequencerMailboxHealth("sm1", "HEALTHY", null);

      expect(mockPrisma.sequencerMailbox.update).toHaveBeenCalledWith(
        expect.objectContaining({
          data: expect.objectContaining({
            healthStatus: "HEALTHY",
            healthReason: null,
          }),
        }),
      );
    });
  });

  describe("findSequencerMailboxByProviderAccountId", () => {
    it("should find by provider account ID", async () => {
      mockPrisma.sequencerMailbox.findFirst.mockResolvedValue({
        id: "sm1",
        providerAccountId: "test@instantly.ai",
      });

      const result = await findSequencerMailboxByProviderAccountId("test@instantly.ai");

      expect(result?.providerAccountId).toBe("test@instantly.ai");
    });

    it("should return null when not found", async () => {
      mockPrisma.sequencerMailbox.findFirst.mockResolvedValue(null);

      const result = await findSequencerMailboxByProviderAccountId("unknown@x.com");

      expect(result).toBeNull();
    });
  });

  describe("findSequencerByTypeAndApiKey", () => {
    it("should find sequencer by type and API key", async () => {
      mockPrisma.sequencer.findFirst.mockResolvedValue({
        id: "seq1",
        type: "INSTANTLY",
        apiKey: "key123",
      });

      const result = await findSequencerByTypeAndApiKey("INSTANTLY", "key123");

      expect(result?.id).toBe("seq1");
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   CUSTOMER REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("CustomerRepository (deep)", () => {
  describe("findCustomersPaginated", () => {
    it("should return paginated customers", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([{ id: "c1" }]);
      mockPrisma.customer.count.mockResolvedValue(1);

      const result = await findCustomersPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
    });

    it("should apply status filter", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);

      await findCustomersPaginated({
        userId: "user_1",
        statuses: ["ACTIVE"],
      });

      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ["ACTIVE"] },
          }),
        }),
      );
    });

    it("should apply search filter", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);

      await findCustomersPaginated({
        userId: "user_1",
        search: "Acme",
      });

      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });

    it("should calculate correct skip for page 4", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(100);

      const result = await findCustomersPaginated({ userId: "user_1", page: 4 });

      expect(result.page).toBe(4);
      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 60 }),
      );
    });
  });

  describe("countCustomersByStatusGroup", () => {
    it("should return counts grouped by status", async () => {
      mockPrisma.customer.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { status: 12 } },
        { status: "INACTIVE", _count: { status: 3 } },
      ]);

      const result = await countCustomersByStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ ACTIVE: 12, INACTIVE: 3 });
    });

    it("should return empty object for no customers", async () => {
      mockPrisma.customer.groupBy.mockResolvedValue([]);

      const result = await countCustomersByStatusGroup({ userId: "user_1" });

      expect(result).toEqual({});
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   BOOKING REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("BookingRepository (deep)", () => {
  describe("updateBooking", () => {
    it("should update booking within a transaction", async () => {
      mockPrisma.bookingAttendee.deleteMany.mockResolvedValue({ count: 1 });
      mockPrisma.booking.update.mockResolvedValue({
        id: "b1",
        status: "UPDATED",
        attendees: [{ email: "new@test.com" }],
      });

      await updateBooking("b1", "user_1", {
        mailboxId: "mb_1",
        subject: "Updated Meeting",
        meetLink: "https://meet.google.com/updated",
        startTime: new Date(),
        duration: 45,
        timezone: "UTC",
        includeUserAsGuest: true,
        attendeeEmails: ["new@test.com"],
      });

      expect(mockPrisma.$transaction).toHaveBeenCalled();
    });
  });

  describe("findBookingsByUser — with status filter", () => {
    it("should filter by status", async () => {
      mockPrisma.booking.findMany.mockResolvedValue([]);
      mockPrisma.booking.count.mockResolvedValue(0);

      const result = await findBookingsByUser({
        userId: "user_1",
        status: "CANCELLED",
        page: 1,
      });

      expect(result.items).toEqual([]);
      expect(result.total).toBe(0);
    });

    it("should calculate correct skip for page 3", async () => {
      mockPrisma.booking.findMany.mockResolvedValue([]);
      mockPrisma.booking.count.mockResolvedValue(60);

      const result = await findBookingsByUser({
        userId: "user_1",
        page: 3,
      });

      expect(result.page).toBe(3);
    });
  });
});

/* ═══════════════════════════════════════════════════════════════════════════
   WARMUP STRATEGY REPOSITORY — Untested Methods
   ═══════════════════════════════════════════════════════════════════════════ */

describe("WarmupStrategyRepository (deep)", () => {
  describe("findWarmupStrategiesByCustomerId", () => {
    it("should return strategies for customer with user scope", async () => {
      mockPrisma.warmupStrategy.findMany.mockResolvedValue([
        { id: "ws1", customerId: "c1" },
      ]);

      const result = await findWarmupStrategiesByCustomerId("c1", "user_1");

      expect(result).toHaveLength(1);
      expect(mockPrisma.warmupStrategy.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            customerId: "c1",
            userId: "user_1",
          }),
        }),
      );
    });
  });

  describe("findDefaultStrategyForCustomer", () => {
    it("should return customer-level default strategy", async () => {
      mockPrisma.warmupStrategy.findFirst.mockResolvedValue({
        id: "ws1",
        isDefault: true,
        customerId: "c1",
      });

      const result = await findDefaultStrategyForCustomer("c1", "user_1");

      expect(result?.isDefault).toBe(true);
    });

    it("should return null when no customer default exists", async () => {
      mockPrisma.warmupStrategy.findFirst.mockResolvedValue(null);

      const result = await findDefaultStrategyForCustomer("c1", "user_1");

      expect(result).toBeNull();
    });
  });

  describe("unsetCustomerDefault", () => {
    it("should clear isDefault for customer strategies", async () => {
      mockPrisma.warmupStrategy.updateMany.mockResolvedValue({ count: 1 });

      const result = await unsetCustomerDefault("c1", "user_1");

      expect(result.count).toBe(1);
      expect(mockPrisma.warmupStrategy.updateMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            customerId: "c1",
            isDefault: true,
          }),
        }),
      );
    });
  });

  describe("findActiveLinksForStrategy — customer default branch", () => {
    it("should include customer mailboxes without explicit strategy", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([
        { id: "sm1", mailboxId: "mb1" },
      ]);

      const result = await findActiveLinksForStrategy("ws1", true, "c1", "user_1");

      expect(result).toHaveLength(1);
      // Should query with OR conditions including the customer default branch
      expect(mockPrisma.sequencerMailbox.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: expect.any(Array),
          }),
        }),
      );
    });
  });

  describe("findActiveLinksForStrategy — global default branch", () => {
    it("should exclude customers with their own defaults", async () => {
      // First call: find customer IDs that have their own defaults
      mockPrisma.warmupStrategy.findMany.mockResolvedValue([
        { customerId: "c_with_default" },
      ]);
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([]);

      const result = await findActiveLinksForStrategy("ws1", true, null, "user_1");

      expect(result).toEqual([]);
      // Should have queried for customer defaults first
      expect(mockPrisma.warmupStrategy.findMany).toHaveBeenCalled();
    });
  });

  describe("findActiveLinksForStrategy — non-default", () => {
    it("should only query explicit assignments when not default", async () => {
      mockPrisma.sequencerMailbox.findMany.mockResolvedValue([
        { id: "sm1" },
      ]);

      const result = await findActiveLinksForStrategy("ws1", false, null, "user_1");

      expect(result).toHaveLength(1);
    });
  });
});
