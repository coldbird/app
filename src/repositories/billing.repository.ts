import { prisma } from "@/lib/db";
import type { CurrencyCode, VaRateType } from "@/types/billing.types";

// ── Includes ─────────────────────────────────────────────────────────────────

/**
 * Nested include to get all mailboxes (non-deleted) per user for billing count.
 */
const BILLING_USER_INCLUDE = {
  billingProfile: true,
  customers: {
    select: {
      domains: {
        where: { deletedAt: null },
        select: {
          mailboxes: {
            where: { deletedAt: null },
            select: { id: true, provider: true, status: true },
          },
        },
      },
    },
  },
} as const;

// ── Queries ───────────────────────────────────────────────────────────────────

export async function findAllUsersForBilling() {
  return prisma.user.findMany({
    include: BILLING_USER_INCLUDE,
    orderBy: { createdAt: "asc" },
  });
}

export async function findUserForBillingProfile(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    include: BILLING_USER_INCLUDE,
  });
}

export async function findBillingProfile(userId: string) {
  return prisma.billingProfile.findUnique({ where: { userId } });
}

// ── Mutations ─────────────────────────────────────────────────────────────────

interface BillingProfileData {
  readonly companyName?: string;
  readonly addressLine1?: string;
  readonly addressLine2?: string | null;
  readonly city?: string;
  readonly state?: string | null;
  readonly country?: string;
  readonly postalCode?: string | null;
  readonly applyGst?: boolean;
  readonly gstNumber?: string | null;
  readonly gstStateCode?: string | null;
  readonly currency?: CurrencyCode;
  readonly billingStartDate?: Date;
  readonly gsuiteListedPrice?: number;
  readonly gsuiteBilledPrice?: number;
  readonly outlookListedPrice?: number;
  readonly outlookBilledPrice?: number;
  readonly smtpListedPrice?: number;
  readonly smtpBilledPrice?: number;
  readonly coldinfraListedPrice?: number;
  readonly coldinfraBilledPrice?: number;
  readonly vaEnabled?: boolean;
  readonly vaCount?: number;
  readonly vaRateType?: VaRateType;
  readonly vaRate?: number;
  readonly placementTestingEnabled?: boolean;
  readonly placementTestingRatePerMailbox?: number;
}

export async function upsertBillingProfile(userId: string, data: BillingProfileData) {
  const payload = {
    userId,
    companyName: data.companyName ?? "",
    addressLine1: data.addressLine1 ?? "",
    addressLine2: data.addressLine2 ?? null,
    city: data.city ?? "",
    state: data.state ?? null,
    country: data.country ?? "",
    postalCode: data.postalCode ?? null,
    applyGst: data.applyGst ?? false,
    gstNumber: data.gstNumber ?? null,
    gstStateCode: data.gstStateCode ?? null,
    currency: data.currency ?? "USD",
    billingStartDate: data.billingStartDate ?? new Date(),
    gsuiteListedPrice: data.gsuiteListedPrice ?? 0,
    gsuiteBilledPrice: data.gsuiteBilledPrice ?? 0,
    outlookListedPrice: data.outlookListedPrice ?? 0,
    outlookBilledPrice: data.outlookBilledPrice ?? 0,
    smtpListedPrice: data.smtpListedPrice ?? 0,
    smtpBilledPrice: data.smtpBilledPrice ?? 0,
    coldinfraListedPrice: data.coldinfraListedPrice ?? 1.5,
    coldinfraBilledPrice: data.coldinfraBilledPrice ?? 1.5,
    vaEnabled: data.vaEnabled ?? false,
    vaCount: data.vaCount ?? 1,
    vaRateType: data.vaRateType ?? "MONTHLY",
    vaRate: data.vaRate ?? 0,
    placementTestingEnabled: data.placementTestingEnabled ?? false,
    placementTestingRatePerMailbox: data.placementTestingRatePerMailbox ?? 0,
  };

  return prisma.billingProfile.upsert({
    where: { userId },
    create: payload,
    update: payload,
  });
}

/** Returns all billing profiles — used by billing cycle cron to find today's users. */
export async function findAllBillingProfiles() {
  return prisma.billingProfile.findMany({
    select: {
      userId: true,
      billingStartDate: true,
    },
  });
}
