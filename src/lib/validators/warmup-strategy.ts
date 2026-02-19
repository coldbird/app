import { z } from "zod";
import { idSchema } from "./shared";

// ─── Shared Warmup Field Fragments ──────────────────────────────────────────

const warmupDailyLimit = z.coerce.number().int().min(1).max(200);
const warmupIncrementPerDay = z.coerce.number().int().min(0).max(10);
const warmupDisableSlowRamp = z.coerce.boolean();
const warmupWeekdaysOnly = z.coerce.boolean();
const warmupReadEmulation = z.coerce.boolean();
const warmupCustomTrackingDomain = z.coerce.boolean();
const warmupOpenRate = z.coerce.number().int().min(1).max(100);
const warmupReplyRate = z.coerce.number().int().min(1).max(100);
const warmupSpamProtection = z.coerce.number().int().min(0).max(100);
const warmupMarkImportant = z.coerce.number().int().min(0).max(100);

// ─── Warmup Strategy Validators ─────────────────────────────────────────────

export const createWarmupStrategySchema = z.object({
  name: z.string().min(1, "Name is required.").max(100),
  isDefault: z.coerce.boolean().optional().default(false),
  customerId: z.string().optional(),
  dailyWarmupLimit: warmupDailyLimit.optional().default(20),
  incrementPerDay: warmupIncrementPerDay.optional().default(0),
  disableSlowRamp: warmupDisableSlowRamp.optional().default(true),
  weekdaysOnly: warmupWeekdaysOnly.optional().default(false),
  readEmulation: warmupReadEmulation.optional().default(true),
  warmCustomTrackingDomain: warmupCustomTrackingDomain.optional().default(false),
  openRate: warmupOpenRate.optional().default(87),
  replyRate: warmupReplyRate.optional().default(87),
  spamProtection: warmupSpamProtection.optional().default(100),
  markImportant: warmupMarkImportant.optional().default(36),
  tagIds: z.array(z.string()).optional().default([]),
});

export const updateWarmupStrategySchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(100).optional(),
  isDefault: z.coerce.boolean().optional(),
  customerId: z.string().nullable().optional(),
  dailyWarmupLimit: warmupDailyLimit.optional(),
  incrementPerDay: warmupIncrementPerDay.optional(),
  disableSlowRamp: warmupDisableSlowRamp.optional(),
  weekdaysOnly: warmupWeekdaysOnly.optional(),
  readEmulation: warmupReadEmulation.optional(),
  warmCustomTrackingDomain: warmupCustomTrackingDomain.optional(),
  openRate: warmupOpenRate.optional(),
  replyRate: warmupReplyRate.optional(),
  spamProtection: warmupSpamProtection.optional(),
  markImportant: warmupMarkImportant.optional(),
  tagIds: z.array(z.string()).optional(),
});

// ─── Per-Mailbox Warmup Override Validators ─────────────────────────────────

/** Schema for saving per-mailbox warmup overrides. All fields required (diff computed in service). */
export const updateMailboxWarmupOverridesSchema = z.object({
  mailboxId: idSchema,
  dailyWarmupLimit: warmupDailyLimit,
  incrementPerDay: warmupIncrementPerDay,
  disableSlowRamp: warmupDisableSlowRamp,
  openRate: warmupOpenRate,
  replyRate: warmupReplyRate,
  spamProtection: warmupSpamProtection,
  markImportant: warmupMarkImportant,
  weekdaysOnly: warmupWeekdaysOnly,
  readEmulation: warmupReadEmulation,
  warmCustomTrackingDomain: warmupCustomTrackingDomain,
  tagIds: z.array(z.string()).optional().default([]),
});

export type CreateWarmupStrategyInput = z.infer<typeof createWarmupStrategySchema>;
export type UpdateWarmupStrategyInput = z.infer<typeof updateWarmupStrategySchema>;
export type UpdateMailboxWarmupOverridesInput = z.infer<typeof updateMailboxWarmupOverridesSchema>;
