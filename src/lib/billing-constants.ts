export const BILLING_DEFAULTS = {
  gsuiteListedPrice: 5.0,
  gsuiteBilledPrice: 5.0,
  outlookListedPrice: 5.0,
  outlookBilledPrice: 5.0,
  smtpListedPrice: 5.0,
  smtpBilledPrice: 5.0,
  coldinfraListedPrice: 1.5,
  coldinfraBilledPrice: 1.5,
  vaRate: 750.0,
  vaRateType: "MONTHLY" as const,
  vaCount: 1,
  placementTestingRatePerMailbox: 0.5,
  currency: "USD" as const,
} as const;

/** Currency symbol map for display. */
export const CURRENCY_SYMBOL: Record<string, string> = {
  USD: "$",
  INR: "₹",
  EUR: "€",
};

/** Multipliers to convert VA rate to monthly equivalent for bill preview. */
export const VA_MONTHLY_MULTIPLIER = {
  MONTHLY: 1,
  DAILY: 30,
  HOURLY: 240, // 8 hrs/day × 30 days
} as const;

/**
 * Working hours per day used for HOURLY VA billing in actual monthly bills.
 * Distinct from VA_MONTHLY_MULTIPLIER which is only for preview estimates.
 */
export const HOURS_PER_WORK_DAY = 8;
