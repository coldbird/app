export const VA_RATE_TYPES = ["MONTHLY", "DAILY", "HOURLY"] as const;
export type VaRateType = (typeof VA_RATE_TYPES)[number];

export const CURRENCIES = ["USD", "INR", "EUR"] as const;
export type CurrencyCode = (typeof CURRENCIES)[number];

export interface MailboxCounts {
  readonly gsuite: number;
  readonly outlook: number;
  readonly smtp: number;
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
