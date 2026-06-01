import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { ColdInfraStatus } from "@/prisma/enums";

// ─── Mock prisma ─────────────────────────────────────────────────────────────

const mockPrisma = {
  coldInfraProvision: {
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
  },
  domain: {
    findMany: jest.fn<any>(),
  },
  mailbox: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
  },
  virtualProfile: {
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
  },
  $transaction: jest.fn<any>(),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

// ─── SUT ─────────────────────────────────────────────────────────────────────

import {
  findColdInfraByDomain,
  findCompletedInfraByCustomer,
  createColdInfraProvision,
  updateColdInfraStatus,
  appendStepLog,
  markColdInfraFailed,
  markColdInfraCompleted,
  findDomainsEligibleForAutoProvision,
  findPendingColdInfraMailboxIdsByDomain,
  markSystemMailboxesCreated,
  createSystemMailboxRecords,
  SYSTEM_LOCAL_PARTS,
  type StepLogEntry,
} from "./cold-infra.repository";

// ─── Helpers ─────────────────────────────────────────────────────────────────

beforeEach(() => { jest.clearAllMocks(); });

const baseProvision = {
  id: "prov-1",
  customerId: "cust-1",
  domainId: "dom-1",
  status: "PENDING" as ColdInfraStatus,
  resourceGroup: null,
  ecsName: null,
  ecsId: null,
  acsName: null,
  acsId: null,
  azureDomainName: null,
  azureDomainId: null,
  verificationRecords: null,
  stepLog: null,
  errorMessage: null,
  failedStep: null,
  startedAt: null,
  completedAt: null,
  createdAt: new Date(),
  updatedAt: new Date(),
};

// ─── findColdInfraByDomain ───────────────────────────────────────────────────

describe("findColdInfraByDomain", () => {
  it("returns provision when found", async () => {
    mockPrisma.coldInfraProvision.findUnique.mockResolvedValue(baseProvision);

    const result = await findColdInfraByDomain("dom-1");

    expect(result).toEqual(baseProvision);
    expect(mockPrisma.coldInfraProvision.findUnique).toHaveBeenCalledWith({
      where: { domainId: "dom-1" },
    });
  });

  it("returns null when not found", async () => {
    mockPrisma.coldInfraProvision.findUnique.mockResolvedValue(null);
    const result = await findColdInfraByDomain("dom-99");
    expect(result).toBeNull();
  });
});

// ─── findCompletedInfraByCustomer ────────────────────────────────────────────

describe("findCompletedInfraByCustomer", () => {
  it("returns the first COMPLETED provision for the customer", async () => {
    const completed = {
      ...baseProvision,
      status: "COMPLETED" as ColdInfraStatus,
      resourceGroup: "coldbirds-rg-abc",
      ecsName: "coldbirds-ecs-abc",
      ecsId: "/sub/rg/ecs",
      acsName: "coldbirds-acs-abc",
      acsId: "/sub/rg/acs",
    };
    mockPrisma.coldInfraProvision.findFirst.mockResolvedValue(completed);

    const result = await findCompletedInfraByCustomer("cust-1");

    expect(result).toEqual(completed);
    expect(mockPrisma.coldInfraProvision.findFirst).toHaveBeenCalledWith({
      where: { customerId: "cust-1", status: "COMPLETED" },
      select: expect.objectContaining({
        resourceGroup: true,
        ecsName: true,
        ecsId: true,
        acsName: true,
        acsId: true,
      }),
    });
  });

  it("returns null when no completed provision exists", async () => {
    mockPrisma.coldInfraProvision.findFirst.mockResolvedValue(null);
    const result = await findCompletedInfraByCustomer("cust-new");
    expect(result).toBeNull();
  });
});

// ─── createColdInfraProvision ─────────────────────────────────────────────────

describe("createColdInfraProvision", () => {
  it("creates provision with PENDING status and sets startedAt", async () => {
    mockPrisma.coldInfraProvision.create.mockResolvedValue(baseProvision);

    await createColdInfraProvision("cust-1", "dom-1", "send.example.com");

    expect(mockPrisma.coldInfraProvision.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        customerId: "cust-1",
        domainId: "dom-1",
        azureDomainName: "send.example.com",
        status: "PENDING",
        startedAt: expect.any(Date),
      }),
    });
  });
});

// ─── updateColdInfraStatus ────────────────────────────────────────────────────

describe("updateColdInfraStatus", () => {
  it("updates status with optional patch fields", async () => {
    mockPrisma.coldInfraProvision.update.mockResolvedValue({
      ...baseProvision,
      status: "CREATING_RESOURCE_GROUP",
      resourceGroup: "rg-abc",
    });

    await updateColdInfraStatus("prov-1", "CREATING_RESOURCE_GROUP", {
      resourceGroup: "rg-abc",
    });

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: expect.objectContaining({
        status: "CREATING_RESOURCE_GROUP",
        resourceGroup: "rg-abc",
      }),
    });
  });

  it("updates only status when no patch provided", async () => {
    mockPrisma.coldInfraProvision.update.mockResolvedValue(baseProvision);

    await updateColdInfraStatus("prov-1", "ADDING_DOMAIN");

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: { status: "ADDING_DOMAIN" },
    });
  });
});

// ─── appendStepLog ────────────────────────────────────────────────────────────

describe("appendStepLog", () => {
  it("appends entry to existing stepLog", async () => {
    const existingLog = [{ step: "PENDING", status: "ok", at: "2026-01-01T00:00:00Z" }];
    mockPrisma.coldInfraProvision.findUnique.mockResolvedValue({
      stepLog: existingLog,
    });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await appendStepLog("prov-1", {
      step: "CREATING_RESOURCE_GROUP",
      status: "ok",
      at: "2026-01-01T00:01:00Z",
    });

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: {
        stepLog: [
          { step: "PENDING", status: "ok", at: "2026-01-01T00:00:00Z" },
          { step: "CREATING_RESOURCE_GROUP", status: "ok", at: "2026-01-01T00:01:00Z" },
        ],
      },
    });
  });

  it("creates new stepLog when none exists", async () => {
    mockPrisma.coldInfraProvision.findUnique.mockResolvedValue({ stepLog: null });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await appendStepLog("prov-1", {
      step: "PENDING",
      status: "pending",
      at: "2026-01-01T00:00:00Z",
    });

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: {
        stepLog: [{ step: "PENDING", status: "pending", at: "2026-01-01T00:00:00Z" }],
      },
    });
  });

  it("trims stepLog to last 15 entries when it exceeds the cap", async () => {
    const manyEntries = Array.from({ length: 16 }, (_, i) => ({
      step: "VERIFYING_DOMAIN",
      status: "pending",
      at: `2026-01-01T00:${String(i).padStart(2, "0")}:00Z`,
    }));
    mockPrisma.coldInfraProvision.findUnique.mockResolvedValue({ stepLog: manyEntries });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    const newEntry: StepLogEntry = { step: "VERIFYING_DOMAIN", status: "pending", at: "2026-01-01T00:16:00Z" };
    await appendStepLog("prov-1", newEntry);

    const saved = (mockPrisma.coldInfraProvision.update.mock.calls[0] as [{ data: { stepLog: unknown[] } }])[0].data.stepLog;
    expect(saved).toHaveLength(15);
    expect((saved as Array<{ at: string }>).at(-1)?.at).toBe("2026-01-01T00:16:00Z");
  });
});

// ─── markColdInfraFailed ──────────────────────────────────────────────────────

describe("markColdInfraFailed", () => {
  it("sets status FAILED, failedStep, and errorMessage", async () => {
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await markColdInfraFailed("prov-1", "CREATING_ACS", "Network timeout");

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: {
        status: "FAILED",
        failedStep: "CREATING_ACS",
        errorMessage: "Network timeout",
      },
    });
  });
});

// ─── markColdInfraCompleted ───────────────────────────────────────────────────

describe("markColdInfraCompleted", () => {
  it("sets status COMPLETED and completedAt", async () => {
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await markColdInfraCompleted("prov-1");

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: {
        status: "COMPLETED",
        completedAt: expect.any(Date),
      },
    });
  });
});

// ─── findDomainsEligibleForAutoProvision ──────────────────────────────────────

describe("findDomainsEligibleForAutoProvision", () => {
  it("returns matching domains with customerId and hasColdInfraProvision flag", async () => {
    // Simulate DB row: domain with existing provision record
    const dbRow = { id: "dom-1", name: "example.com", customerId: "cust-1", coldInfraProvision: { id: "prov-1" } };
    mockPrisma.domain.findMany.mockResolvedValue([dbRow]);

    const result = await findDomainsEligibleForAutoProvision();

    expect(result).toEqual([
      { id: "dom-1", name: "example.com", customerId: "cust-1", hasColdInfraProvision: true },
    ]);
    expect(mockPrisma.domain.findMany).toHaveBeenCalledWith({
      where: {
        deletedAt: null,
        nameserverStatus: "ACTIVE",
        cloudflareZoneId: { not: null },
        mailboxes: {
          some: {
            deletedAt: null,
            provider: "COLD_INFRA",
            status: "PENDING",
          },
        },
      },
      select: { id: true, name: true, customerId: true, coldInfraProvision: { select: { id: true } } },
    });
  });

  it("returns hasColdInfraProvision:false when domain has no provision record", async () => {
    const dbRow = { id: "dom-2", name: "new.com", customerId: "cust-2", coldInfraProvision: null };
    mockPrisma.domain.findMany.mockResolvedValue([dbRow]);

    const result = await findDomainsEligibleForAutoProvision();

    expect(result).toEqual([
      { id: "dom-2", name: "new.com", customerId: "cust-2", hasColdInfraProvision: false },
    ]);
  });

  it("returns empty array when no eligible domains", async () => {
    mockPrisma.domain.findMany.mockResolvedValue([]);
    const result = await findDomainsEligibleForAutoProvision();
    expect(result).toEqual([]);
  });
});

// ─── findPendingColdInfraMailboxIdsByDomain ───────────────────────────────────

describe("findPendingColdInfraMailboxIdsByDomain", () => {
  it("returns mailbox IDs for PENDING COLD_INFRA mailboxes", async () => {
    mockPrisma.mailbox.findMany.mockResolvedValue([{ id: "mb-1" }, { id: "mb-2" }]);

    const result = await findPendingColdInfraMailboxIdsByDomain("dom-1");

    expect(result).toEqual(["mb-1", "mb-2"]);
    expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith({
      where: {
        domainId: "dom-1",
        deletedAt: null,
        provider: "COLD_INFRA",
        status: "PENDING",
      },
      select: { id: true },
    });
  });

  it("returns empty array when no pending mailboxes", async () => {
    mockPrisma.mailbox.findMany.mockResolvedValue([]);
    const result = await findPendingColdInfraMailboxIdsByDomain("dom-99");
    expect(result).toEqual([]);
  });
});

// ─── markSystemMailboxesCreated ──────────────────────────────────────────────

describe("markSystemMailboxesCreated", () => {
  it("sets systemMailboxesCreated to true on the provision", async () => {
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await markSystemMailboxesCreated("prov-1");

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: { systemMailboxesCreated: true },
    });
  });
});

// ─── createSystemMailboxRecords ──────────────────────────────────────────────

describe("createSystemMailboxRecords", () => {
  const input = {
    provisionId: "prov-1",
    customerId: "cust-1",
    domainId: "dom-1",
    domainName: "send.example.com",
  };

  it("creates 3 mailboxes and 1 VP on first call", async () => {
    // $transaction passes the prisma client through — we simulate it running the callback
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));
    // No existing VP
    mockPrisma.virtualProfile.findFirst.mockResolvedValue(null);
    mockPrisma.virtualProfile.create.mockResolvedValue({ id: "vp-sys" });
    // No existing mailboxes
    mockPrisma.mailbox.findFirst.mockResolvedValue(null);
    mockPrisma.mailbox.create.mockResolvedValue({ id: "mb-new" });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    const result = await createSystemMailboxRecords(input);

    expect(result).toEqual({ createdCount: 3, skippedCount: 0 });
    // VP created once
    expect(mockPrisma.virtualProfile.create).toHaveBeenCalledTimes(1);
    expect(mockPrisma.virtualProfile.create).toHaveBeenCalledWith({
      data: { customerId: "cust-1", firstName: "System", lastName: "Mailbox" },
    });
    // 3 mailbox creates
    expect(mockPrisma.mailbox.create).toHaveBeenCalledTimes(3);
    for (const localPart of SYSTEM_LOCAL_PARTS) {
      expect(mockPrisma.mailbox.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          emailAddress: `${localPart}@send.example.com`,
          provider: "COLD_INFRA",
          status: "PENDING",
          isSystem: true,
          domainId: "dom-1",
          virtualProfileId: "vp-sys",
        }),
      });
    }
    // systemMailboxesCreated flag set
    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: { systemMailboxesCreated: true },
    });
  });

  it("reuses existing VP when one already exists for the customer", async () => {
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));
    mockPrisma.virtualProfile.findFirst.mockResolvedValue({ id: "vp-existing" });
    mockPrisma.mailbox.findFirst.mockResolvedValue(null);
    mockPrisma.mailbox.create.mockResolvedValue({ id: "mb-new" });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await createSystemMailboxRecords(input);

    expect(mockPrisma.virtualProfile.create).not.toHaveBeenCalled();
    expect(mockPrisma.mailbox.create).toHaveBeenCalledTimes(3);
    // All 3 use the existing VP
    for (const call of mockPrisma.mailbox.create.mock.calls) {
      expect((call as [{ data: { virtualProfileId: string } }])[0].data.virtualProfileId).toBe("vp-existing");
    }
  });

  it("skips mailbox when email already exists (active)", async () => {
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));
    mockPrisma.virtualProfile.findFirst.mockResolvedValue({ id: "vp-sys" });
    // bounce@ already exists, others don't
    mockPrisma.mailbox.findFirst
      .mockResolvedValueOnce({ id: "existing-bounce", deletedAt: null })
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(null);
    mockPrisma.mailbox.create.mockResolvedValue({ id: "mb-new" });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    const result = await createSystemMailboxRecords(input);

    expect(result).toEqual({ createdCount: 2, skippedCount: 1 });
    expect(mockPrisma.mailbox.create).toHaveBeenCalledTimes(2);
  });

  it("skips mailbox when a soft-deleted row exists with that email", async () => {
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));
    mockPrisma.virtualProfile.findFirst.mockResolvedValue({ id: "vp-sys" });
    // All 3 exist as soft-deleted
    mockPrisma.mailbox.findFirst.mockResolvedValue({ id: "deleted-mb", deletedAt: new Date() });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    const result = await createSystemMailboxRecords(input);

    expect(result).toEqual({ createdCount: 0, skippedCount: 3 });
    expect(mockPrisma.mailbox.create).not.toHaveBeenCalled();
  });

  it("sets systemMailboxesCreated even when all are skipped", async () => {
    mockPrisma.$transaction.mockImplementation(async (cb: (tx: typeof mockPrisma) => Promise<unknown>) => cb(mockPrisma));
    mockPrisma.virtualProfile.findFirst.mockResolvedValue({ id: "vp-sys" });
    mockPrisma.mailbox.findFirst.mockResolvedValue({ id: "existing", deletedAt: null });
    mockPrisma.coldInfraProvision.update.mockResolvedValue({});

    await createSystemMailboxRecords(input);

    expect(mockPrisma.coldInfraProvision.update).toHaveBeenCalledWith({
      where: { id: "prov-1" },
      data: { systemMailboxesCreated: true },
    });
  });
});
