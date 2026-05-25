import { z } from "zod";
import { idSchema, optionalString } from "./shared";
import { VA_RATE_TYPES, CURRENCIES } from "@/types/billing.types";

const optionalPrice = z.coerce.number().nonnegative("Must be 0 or more.").optional();

export const billingProfileSchema = z.object({
  userId: idSchema,

  // Company & address — all optional for partial saves
  companyName: optionalString(100),
  addressLine1: optionalString(200),
  addressLine2: optionalString(200),
  city: optionalString(100),
  state: optionalString(100),
  country: optionalString(100),
  postalCode: optionalString(20),

  // Tax
  applyGst: z.coerce.boolean().optional(),
  gstNumber: optionalString(20),
  gstStateCode: optionalString(10),

  // Currency
  currency: z.enum(CURRENCIES).optional(),

  // Billing cycle
  billingStartDate: z.coerce.date().optional(),

  // Provider pricing
  gsuiteListedPrice: optionalPrice,
  gsuiteBilledPrice: optionalPrice,
  outlookListedPrice: optionalPrice,
  outlookBilledPrice: optionalPrice,
  smtpListedPrice: optionalPrice,
  smtpBilledPrice: optionalPrice,
  coldinfraListedPrice: optionalPrice,
  coldinfraBilledPrice: optionalPrice,

  // Virtual assistant
  vaEnabled: z.coerce.boolean().optional(),
  vaCount: z.coerce.number().int().min(1).optional(),
  vaRateType: z.enum(VA_RATE_TYPES).optional(),
  vaRate: optionalPrice,

  // Placement testing
  placementTestingEnabled: z.coerce.boolean().optional(),
  placementTestingRatePerMailbox: optionalPrice,
});

export type BillingProfileInput = z.infer<typeof billingProfileSchema>;

export const applyDiscountsSchema = z.object({
  billId: idSchema,
  mailboxDiscount: z.coerce.number().nonnegative("Must be 0 or more.").default(0),
  vaDiscount: z.coerce.number().nonnegative("Must be 0 or more.").default(0),
  placementDiscount: z.coerce.number().nonnegative("Must be 0 or more.").default(0),
  discountNote: optionalString(500),
});

export type ApplyDiscountsInput = z.infer<typeof applyDiscountsSchema>;
