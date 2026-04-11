import type { ActionResult } from "@/types";
import type {
  CurrencyCode,
  MailboxCounts,
  BillBreakdown,
  UserBillingRow,
  BillingProfileData,
  SerializedBillingProfile,
  VaRateType,
} from "@/types/billing.types";
import { VA_MONTHLY_MULTIPLIER } from "@/lib/billing-constants";
import {
  findAllUsersForBilling,
  findUserForBillingProfile,
  upsertBillingProfile,
} from "@/repositories/billing.repository";
import type { BillingProfileInput } from "@/lib/validators/billing";

// ── Statuses that count toward a monthly invoice ──────────────────────────────

const BILLABLE_STATUSES = new Set(["ACTIVE", "WARMING", "PAUSED"]);

// ── Helpers ───────────────────────────────────────────────────────────────────

function extractMailboxCounts(
  customers: Array<{
    domains: Array<{
      mailboxes: Array<{ id: string; provider: string; status: string }>;
    }>;
  }>,
): MailboxCounts {
  let gsuite = 0;
  let outlook = 0;
  let smtp = 0;

  for (const customer of customers) {
    for (const domain of customer.domains) {
      for (const mailbox of domain.mailboxes) {
        if (!BILLABLE_STATUSES.has(mailbox.status)) continue;
        if (mailbox.provider === "GSUITE") gsuite++;
        else if (mailbox.provider === "MICROSOFT365") outlook++;
        else if (mailbox.provider === "SMTP") smtp++;
      }
    }
  }

  return { gsuite, outlook, smtp, total: gsuite + outlook + smtp };
}

function serializeProfile(
  p: {
    id: string;
    userId: string;
    companyName: string;
    addressLine1: string;
    addressLine2: string | null;
    city: string;
    state: string | null;
    country: string;
    postalCode: string | null;
    applyGst: boolean;
    gstNumber: string | null;
    gstStateCode: string | null;
    currency: string;
    billingStartDate: Date;
    gsuiteListedPrice: { toNumber(): number } | number;
    gsuiteBilledPrice: { toNumber(): number } | number;
    outlookListedPrice: { toNumber(): number } | number;
    outlookBilledPrice: { toNumber(): number } | number;
    smtpListedPrice: { toNumber(): number } | number;
    smtpBilledPrice: { toNumber(): number } | number;
    vaEnabled: boolean;
    vaCount: number;
    vaRateType: string;
    vaRate: { toNumber(): number } | number;
    placementTestingEnabled: boolean;
    placementTestingRatePerMailbox: { toNumber(): number } | number;
    createdAt: Date;
    updatedAt: Date;
  },
): SerializedBillingProfile {
  const toNum = (v: { toNumber(): number } | number) =>
    typeof v === "number" ? v : v.toNumber();

  return {
    id: p.id,
    userId: p.userId,
    companyName: p.companyName,
    addressLine1: p.addressLine1,
    addressLine2: p.addressLine2,
    city: p.city,
    state: p.state,
    country: p.country,
    postalCode: p.postalCode,
    applyGst: p.applyGst,
    gstNumber: p.gstNumber,
    gstStateCode: p.gstStateCode,
    currency: p.currency as CurrencyCode,
    billingStartDate: p.billingStartDate.toISOString(),
    gsuiteListedPrice: toNum(p.gsuiteListedPrice),
    gsuiteBilledPrice: toNum(p.gsuiteBilledPrice),
    outlookListedPrice: toNum(p.outlookListedPrice),
    outlookBilledPrice: toNum(p.outlookBilledPrice),
    smtpListedPrice: toNum(p.smtpListedPrice),
    smtpBilledPrice: toNum(p.smtpBilledPrice),
    vaEnabled: p.vaEnabled,
    vaCount: p.vaCount,
    vaRateType: p.vaRateType as VaRateType,
    vaRate: toNum(p.vaRate),
    placementTestingEnabled: p.placementTestingEnabled,
    placementTestingRatePerMailbox: toNum(p.placementTestingRatePerMailbox),
    createdAt: p.createdAt.toISOString(),
    updatedAt: p.updatedAt.toISOString(),
  };
}

// ── Pure computation ───────────────────────────────────────────────────────────

export function computeMonthlyBill(
  profile: SerializedBillingProfile,
  counts: MailboxCounts,
): BillBreakdown {
  const mailboxSubtotal =
    counts.gsuite * profile.gsuiteBilledPrice +
    counts.outlook * profile.outlookBilledPrice +
    counts.smtp * profile.smtpBilledPrice;

  const multiplier = VA_MONTHLY_MULTIPLIER[profile.vaRateType];
  const vaSubtotal = profile.vaEnabled
    ? profile.vaCount * profile.vaRate * multiplier
    : 0;

  const placementSubtotal = profile.placementTestingEnabled
    ? counts.total * profile.placementTestingRatePerMailbox
    : 0;

  const subtotal = mailboxSubtotal + vaSubtotal + placementSubtotal;
  const gstAmount = profile.applyGst ? subtotal * 0.18 : 0;
  const total = subtotal + gstAmount;

  return { mailboxSubtotal, vaSubtotal, placementSubtotal, subtotal, gstAmount, total };
}

// ── Service functions ─────────────────────────────────────────────────────────

export async function listUsersForBilling(): Promise<ActionResult<UserBillingRow[]>> {
  const users = await findAllUsersForBilling();

  const rows: UserBillingRow[] = users.map((user) => {
    const counts = extractMailboxCounts(user.customers);
    const hasProfile = user.billingProfile !== null;
    const profile = user.billingProfile ? serializeProfile(user.billingProfile) : null;
    const bill = profile ? computeMonthlyBill(profile, counts) : null;

    return {
      userId: user.id,
      userName: user.name,
      userEmail: user.email,
      hasProfile,
      profile,
      counts,
      bill,
    };
  });

  return { success: true, data: rows };
}

export async function getBillingProfileData(
  userId: string,
): Promise<ActionResult<BillingProfileData>> {
  const user = await findUserForBillingProfile(userId);
  if (!user) {
    return { success: false, error: "User not found." };
  }

  const counts = extractMailboxCounts(user.customers);
  const profile = user.billingProfile ? serializeProfile(user.billingProfile) : null;

  return {
    success: true,
    data: {
      profile,
      counts,
      userName: user.name,
      userEmail: user.email,
    },
  };
}

export async function saveBillingProfile(
  userId: string,
  data: Omit<BillingProfileInput, "userId">,
): Promise<ActionResult> {
  await upsertBillingProfile(userId, data);
  return { success: true };
}
