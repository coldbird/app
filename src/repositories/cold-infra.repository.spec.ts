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
  },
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
