export const VA_RATE_TYPES = ["MONTHLY", "DAILY", "HOURLY"] as const;
export type VaRateType = (typeof VA_RATE_TYPES)[number];

export const CURRENCIES = ["USD", "INR", "EUR"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export interface MailboxCounts {
  readonly gsuite: number;
  readonly outlook: number;
  readonly smtp: number;
  readonly coldinfra: number;
  readonly total: number;
}

export interface BillBreakdown {
  readonly mailboxSubtotal: number;
  readonly vaSubtotal: number;
  readonly placementSubtotal: number;
  readonly subtotal: number;
  readonly gstAmount: number;
  readonly total: number;
}

export interface SerializedBillingProfile {
  readonly id: string;
  readonly userId: string;
  readonly companyName: string;
  readonly addressLine1: string;
  readonly addressLine2: string | null;
  readonly city: string;
  readonly state: string | null;
  readonly country: string;
  readonly postalCode: string | null;
  readonly applyGst: boolean;
  readonly gstNumber: string | null;
  readonly gstStateCode: string | null;
  readonly currency: CurrencyCode;
  readonly billingStartDate: string;
  readonly gsuiteListedPrice: number;
  readonly gsuiteBilledPrice: number;
  readonly outlookListedPrice: number;
  readonly outlookBilledPrice: number;
  readonly smtpListedPrice: number;
  readonly smtpBilledPrice: number;
  readonly coldinfraListedPrice: number;
  readonly coldinfraBilledPrice: number;
  readonly vaEnabled: boolean;
  readonly vaCount: number;
  readonly vaRateType: VaRateType;
  readonly vaRate: number;
  readonly placementTestingEnabled: boolean;
  readonly placementTestingRatePerMailbox: number;
  readonly createdAt: string;
  readonly updatedAt: string;
}

export interface UserBillingRow {
  readonly userId: string;
  readonly userName: string | null;
  readonly userEmail: string;
  readonly hasProfile: boolean;
  readonly profile: SerializedBillingProfile | null;
  readonly counts: MailboxCounts;
  readonly bill: BillBreakdown | null;
}

export interface BillingProfileData {
  readonly profile: SerializedBillingProfile | null;
  readonly counts: MailboxCounts;
  readonly userName: string | null;
  readonly userEmail: string;
}

export interface BillingPaymentProviderPricing {
  readonly provider: string;
  readonly listedPrice: number;
  readonly discountedPrice: number | null;
}

export interface BillingPaymentTaxDetails {
  readonly shouldApply: boolean;
  readonly country: string;
  readonly label: string | null;
}

export interface BillingPaymentVirtualAssistantDetails {
  readonly enabled: boolean;
  readonly count: number;
  readonly rate: number;
  readonly rateType: VaRateType;
  readonly monthlyCost: number;
}

export interface BillingPaymentPlacementTestingDetails {
  readonly enabled: boolean;
  readonly ratePerMailbox: number;
  readonly mailboxCount: number;
  readonly monthlyCost: number;
}

export interface BillingPaymentDetailsEmailData {
  readonly customerName: string;
  readonly customerEmail: string;
  readonly customerAddress: string;
  readonly billingCycleDay: number;
  readonly currency: CurrencyCode;
  readonly tax: BillingPaymentTaxDetails;
  readonly providers: BillingPaymentProviderPricing[];
  readonly virtualAssistant: BillingPaymentVirtualAssistantDetails;
  readonly placementTesting: BillingPaymentPlacementTestingDetails;
}

// ── Monthly Bill Types ────────────────────────────────────────────────────────

/**
 * One mailbox's contribution to a bill period.
 * Stored as JSON in MonthlyBill.lineItems — immutable after creation.
 */
export interface BillLineItem {
  readonly mailboxId: string;
  readonly emailAddress: string;
  /** 'GSUITE' | 'MICROSOFT365' | 'SMTP' | 'COLD_INFRA' */
  readonly provider: string;
  readonly customerId: string;
  readonly customerName: string;
  readonly customerPrimaryDomain: string | null;
  readonly domainName: string;
  readonly mailboxCreatedAt: string;  // ISO date string — raw mailbox createdAt
  readonly mailboxActiveFrom: string; // ISO date string (clamped to period start)
  readonly mailboxActiveTo: string;   // ISO date string (clamped to period end)
  readonly activeDays: number;
  readonly listedPricePerMonth: number;
  readonly billedPricePerMonth: number;
  readonly listedAmount: number;
  readonly billedAmount: number;
  readonly placementRatePerMonth: number;
  readonly placementAmount: number;
}

/** Summary row for the bills list table — lineItems JSON is excluded. */
export interface MonthlyBillSummary {
  readonly id: string;
  readonly userId: string;
  readonly periodStart: string;   // ISO date string
  readonly periodEnd: string;     // ISO date string
  readonly periodDays: number;
  readonly currency: string;
  readonly mailboxCount: number;
  readonly mailboxSubtotal: number;
  readonly vaSubtotal: number;
  readonly placementSubtotal: number;
  readonly subtotal: number;
  readonly gstAmount: number;
  readonly total: number;
  readonly generatedAt: string;   // ISO date string
  readonly invoiceNumber: string | null;
  readonly invoicePath: string | null;
  readonly invoiceGeneratedAt: string | null;
}

/** Full bill with line items for drill-down view. */
export interface MonthlyBillDetail extends MonthlyBillSummary {
  readonly applyGst: boolean;
  readonly vaEnabled: boolean;
  readonly vaCount: number;
  readonly vaRateType: string;
  readonly vaRate: number;
  readonly placementEnabled: boolean;
  readonly placementRatePerMailbox: number;
  readonly mailboxDiscount: number;
  readonly vaDiscount: number;
  readonly placementDiscount: number;
  readonly discountNote: string | null;
  readonly lineItems: BillLineItem[];
}

/** Result of a backfill operation. */
export interface BackfillBillsResult {
  readonly generated: number;
  readonly errors: string[];
}
