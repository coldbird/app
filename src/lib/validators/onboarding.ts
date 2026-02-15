import { z } from "zod";

// ─── Phone & OTP ────────────────────────────────────────────────────────────

export const phoneSubmitSchema = z.object({
  phone: z
    .string()
    .min(10, "Phone number must be at least 10 digits.")
    .max(15, "Phone number is too long.")
    .regex(/^\+?[0-9]+$/, "Please enter a valid phone number."),
});

export type PhoneSubmitInput = z.infer<typeof phoneSubmitSchema>;

export const otpVerifySchema = z.object({
  phone: z.string().min(10).max(15),
  otp: z.string().length(6, "OTP must be 6 digits."),
});

export type OtpVerifyInput = z.infer<typeof otpVerifySchema>;

// ─── WhatsApp Consent ───────────────────────────────────────────────────────

export const whatsappConsentSchema = z.object({
  consent: z.boolean(),
});

export type WhatsappConsentInput = z.infer<typeof whatsappConsentSchema>;

// ─── Marketing Focus ────────────────────────────────────────────────────────

export const marketingFocusSchema = z.object({
  focus: z.enum(["B2B", "B2C", "BOTH"]),
});

export type MarketingFocusInput = z.infer<typeof marketingFocusSchema>;

// ─── Business Type ──────────────────────────────────────────────────────────

export const businessTypeSchema = z.object({
  type: z.enum(["AGENCY", "INHOUSE", "FREELANCER", "RESELLER"]),
});

export type BusinessTypeInput = z.infer<typeof businessTypeSchema>;

// ─── Biggest Pain Point (single-select + other) ────────────────────────────

export const biggestPainPointSchema = z
  .object({
    painPoint: z.string().min(1, "Please select an option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => d.painPoint !== "other" || (d.otherText && d.otherText.trim().length >= 2),
    { message: "Please describe your challenge.", path: ["otherText"] },
  );

export type BiggestPainPointInput = z.infer<typeof biggestPainPointSchema>;

// ─── Mailbox Count (single-select + other) ──────────────────────────────────

export const mailboxCountSchema = z
  .object({
    count: z.string().min(1, "Please select an option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => d.count !== "other" || (d.otherText && d.otherText.trim().length >= 1),
    { message: "Please enter your mailbox count.", path: ["otherText"] },
  );

export type MailboxCountInput = z.infer<typeof mailboxCountSchema>;

// ─── Current Tools (multi-select + other) ───────────────────────────────────

export const currentToolsSchema = z
  .object({
    tools: z.array(z.string()).min(1, "Please select at least one option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => !d.tools.includes("other") || (d.otherText && d.otherText.trim().length >= 2),
    { message: "Please enter the tool name.", path: ["otherText"] },
  );

export type CurrentToolsInput = z.infer<typeof currentToolsSchema>;

// ─── Target Sectors (multi-select + other) ──────────────────────────────────

export const targetSectorsSchema = z
  .object({
    sectors: z.array(z.string()).min(1, "Please select at least one sector."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => !d.sectors.includes("other") || (d.otherText && d.otherText.trim().length >= 2),
    { message: "Please enter your sector.", path: ["otherText"] },
  );

export type TargetSectorsInput = z.infer<typeof targetSectorsSchema>;

// ─── Team Size (single-select + other) ──────────────────────────────────────

export const teamSizeSchema = z
  .object({
    size: z.string().min(1, "Please select an option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => d.size !== "other" || (d.otherText && d.otherText.trim().length >= 1),
    { message: "Please enter your team size.", path: ["otherText"] },
  );

export type TeamSizeInput = z.infer<typeof teamSizeSchema>;

// ─── Experience Duration (single-select + other) ────────────────────────────

export const experienceDurationSchema = z
  .object({
    duration: z.string().min(1, "Please select an option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => d.duration !== "other" || (d.otherText && d.otherText.trim().length >= 2),
    { message: "Please describe your experience.", path: ["otherText"] },
  );

export type ExperienceDurationInput = z.infer<typeof experienceDurationSchema>;

// ─── Expected Reply Rate (multi-select + other) ─────────────────────────────

export const expectedReplyRateSchema = z
  .object({
    rates: z.array(z.string()).min(1, "Please select at least one option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => !d.rates.includes("other") || (d.otherText && d.otherText.trim().length >= 1),
    { message: "Please enter your expected rate.", path: ["otherText"] },
  );

export type ExpectedReplyRateInput = z.infer<typeof expectedReplyRateSchema>;

// ─── Referral Source (multi-select + other) ─────────────────────────────────

export const referralSourceSchema = z
  .object({
    sources: z.array(z.string()).min(1, "Please select at least one option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => !d.sources.includes("other") || (d.otherText && d.otherText.trim().length >= 2),
    { message: "Please tell us where you heard about us.", path: ["otherText"] },
  );

export type ReferralSourceInput = z.infer<typeof referralSourceSchema>;

// ─── Monthly Budget (single-select + other) ─────────────────────────────────

export const monthlyBudgetSchema = z
  .object({
    budget: z.string().min(1, "Please select an option."),
    otherText: z.string().optional(),
  })
  .refine(
    (d) => d.budget !== "other" || (d.otherText && d.otherText.trim().length >= 1),
    { message: "Please enter your budget.", path: ["otherText"] },
  );

export type MonthlyBudgetInput = z.infer<typeof monthlyBudgetSchema>;

// ─── Goals (multi-select + other + notes) ───────────────────────────────────

export const goalsSchema = z
  .object({
    goals: z.array(z.string()).min(1, "Please select at least one goal."),
    otherText: z.string().optional(),
    notes: z.string().max(1000).optional(),
  })
  .refine(
    (d) => !d.goals.includes("other") || (d.otherText && d.otherText.trim().length >= 2),
    { message: "Please describe your goal.", path: ["otherText"] },
  );

export type GoalsInput = z.infer<typeof goalsSchema>;

// ─── Geo Data ────────────────────────────────────────────────────────────────

export const geoDataSchema = z.object({
  country: z.string().max(100).optional().default(""),
  state: z.string().max(200).optional().default(""),
  city: z.string().max(200).optional().default(""),
  timezone: z.string().max(100).optional().default(""),
  ip: z.string().max(45).optional().default(""),
});

export type GeoDataInput = z.infer<typeof geoDataSchema>;
