import { prisma } from "@/lib/db";
import type { ColdInfraStatus } from "@/prisma/enums";
import type { Prisma } from "@/prisma/client";
import { randomBytes } from "crypto";

// ─── Constants ────────────────────────────────────────────────────────────────

export const SYSTEM_LOCAL_PARTS = ["bounce", "postmaster", "noreply-dmarc"] as const;

// ─── Types ───────────────────────────────────────────────────────────────────

export type StepLogEntry = {
  readonly step: string;
  readonly status: "ok" | "error" | "pending";
  readonly at: string; // ISO-8601
  readonly error?: string;
};

export type ColdInfraProvisionPatch = {
  readonly resourceGroup?: string;
  readonly ecsName?: string;
  readonly ecsId?: string;
  readonly acsName?: string;
  readonly acsId?: string;
  readonly azureDomainName?: string;
  readonly azureDomainId?: string;
  readonly verificationRecords?: Prisma.InputJsonValue;
  readonly errorMessage?: string | null;
  readonly failedStep?: string | null;
};

// ─── Queries ─────────────────────────────────────────────────────────────────

export async function findColdInfraByDomain(domainId: string) {
  return prisma.coldInfraProvision.findUnique({ where: { domainId } });
}

export async function findCompletedInfraByCustomer(customerId: string) {
  return prisma.coldInfraProvision.findFirst({
    where: { customerId, status: "COMPLETED" },
    select: {
      id: true,
      resourceGroup: true,
      ecsName: true,
      ecsId: true,
      acsName: true,
      acsId: true,
    },
  });
}

// ─── Mutations ───────────────────────────────────────────────────────────────

export async function createColdInfraProvision(
  customerId: string,
  domainId: string,
  domainName: string
) {
  return prisma.coldInfraProvision.create({
    data: {
      customerId,
      domainId,
      azureDomainName: domainName,
      status: "PENDING",
      startedAt: new Date(),
    },
  });
}

export async function updateColdInfraStatus(
  id: string,
  status: ColdInfraStatus,
  patch?: ColdInfraProvisionPatch
) {
  return prisma.coldInfraProvision.update({
    where: { id },
    data: patch ? { status, ...patch } : { status },
  });
}

const MAX_STEP_LOG_ENTRIES = 15;

export async function appendStepLog(id: string, entry: StepLogEntry) {
  const current = await prisma.coldInfraProvision.findUnique({
    where: { id },
    select: { stepLog: true },
  });

  const existing: StepLogEntry[] = Array.isArray(current?.stepLog)
    ? (current.stepLog as unknown as StepLogEntry[])
    : [];

  const updated = [...existing, entry].slice(-MAX_STEP_LOG_ENTRIES);

  return prisma.coldInfraProvision.update({
    where: { id },
    data: {
      stepLog: updated as unknown as Prisma.InputJsonValue,
    },
  });
}

export async function markColdInfraFailed(
  id: string,
  failedStep: string,
  errorMessage: string
) {
  return prisma.coldInfraProvision.update({
    where: { id },
    data: { status: "FAILED", failedStep, errorMessage },
  });
}

export async function markColdInfraCompleted(id: string) {
  return prisma.coldInfraProvision.update({
    where: { id },
    data: { status: "COMPLETED", completedAt: new Date() },
  });
}

// ─── Auto-provision queries ───────────────────────────────────────────────────

export type EligibleDomain = {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
  /** null when no provision record exists yet — dispatch cron will create one */
  readonly hasColdInfraProvision: boolean;
};

/**
 * Returns domains that have:
 *  - Not soft-deleted
 *  - nameserverStatus = "ACTIVE"
 *  - cloudflareZoneId IS NOT NULL
 *  - At least one PENDING COLD_INFRA mailbox (not soft-deleted)
 *
 * Deliberately includes domains WITHOUT a ColdInfraProvision record so
 * the dispatch cron can auto-create provision records on first encounter.
 */
export async function findDomainsEligibleForAutoProvision(): Promise<EligibleDomain[]> {
  const rows = await prisma.domain.findMany({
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
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    customerId: r.customerId,
    hasColdInfraProvision: r.coldInfraProvision !== null,
  }));
}

/**
 * Returns IDs of PENDING COLD_INFRA mailboxes for a given domain.
 */
export async function findPendingColdInfraMailboxIdsByDomain(domainId: string): Promise<string[]> {
  const rows = await prisma.mailbox.findMany({
    where: {
      domainId,
      deletedAt: null,
      provider: "COLD_INFRA",
      status: "PENDING",
    },
    select: { id: true },
  });
  return rows.map((r) => r.id);
}

// ─── System mailbox helpers ──────────────────────────────────────────────────

export async function markSystemMailboxesCreated(provisionId: string): Promise<void> {
  await prisma.coldInfraProvision.update({
    where: { id: provisionId },
    data: { systemMailboxesCreated: true },
  });
}

export async function createSystemMailboxRecords(input: {
  readonly provisionId: string;
  readonly customerId: string;
  readonly domainId: string;
  readonly domainName: string;
}): Promise<{ readonly createdCount: number; readonly skippedCount: number }> {
  const { provisionId, customerId, domainId, domainName } = input;

  return prisma.$transaction(async (tx) => {
    // Find or create shared "System Mailbox" virtual profile for this customer
    let vp = await tx.virtualProfile.findFirst({
      where: { customerId, firstName: "System", lastName: "Mailbox" },
      select: { id: true },
    });
    if (!vp) {
      vp = await tx.virtualProfile.create({
        data: { customerId, firstName: "System", lastName: "Mailbox" },
      });
    }

    let createdCount = 0;
    let skippedCount = 0;

    for (const localPart of SYSTEM_LOCAL_PARTS) {
      const email = `${localPart}@${domainName}`;

      // Check if a mailbox with this email already exists (including soft-deleted)
      const existing = await tx.mailbox.findFirst({
        where: { emailAddress: email },
        select: { id: true, deletedAt: true },
      });

      if (existing) {
        console.warn(`[createSystemMailboxRecords] skipping ${email} — already exists (id=${existing.id}, deleted=${!!existing.deletedAt})`);
        skippedCount++;
        continue;
      }

      await tx.mailbox.create({
        data: {
          emailAddress: email,
          provider: "COLD_INFRA",
          status: "PENDING",
          isSystem: true,
          domainId,
          virtualProfileId: vp.id,
          password: randomBytes(16).toString("hex"),
        },
      });
      createdCount++;
    }

    // Mark the provision as having system mailboxes created
    await tx.coldInfraProvision.update({
      where: { id: provisionId },
      data: { systemMailboxesCreated: true },
    });

    return { createdCount, skippedCount };
  });
}
