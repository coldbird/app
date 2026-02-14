import { z } from "zod";
import { idSchema } from "./shared";

// ─── Warmup Strategy Validators ─────────────────────────────────────────────

export const createWarmupStrategySchema = z.object({
  name: z.string().min(1, "Name is required.").max(100),
  isDefault: z.coerce.boolean().optional().default(false),
  customerId: z.string().optional(),
  initialDays: z.coerce.number().int().min(1).max(90).optional().default(28),
  initialDailyLimit: z.coerce.number().int().min(1).max(200).optional().default(20),
  initialIncreasePerDay: z.coerce.boolean().optional().default(false),
  postInitialDailyLimit: z.coerce.number().int().min(1).max(500).optional().default(30),
  postInitialIncreasePerDay: z.coerce.boolean().optional().default(true),
  weekdaysOnly: z.coerce.boolean().optional().default(false),
  readEmulation: z.coerce.boolean().optional().default(true),
  warmCustomTrackingDomain: z.coerce.boolean().optional().default(false),
  openRate: z.coerce.number().int().min(1).max(100).optional().default(87),
  spamProtection: z.coerce.number().int().min(1).max(100).optional().default(100),
  markImportant: z.coerce.number().int().min(1).max(100).optional().default(36),
});

export const updateWarmupStrategySchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(100).optional(),
  isDefault: z.coerce.boolean().optional(),
  customerId: z.string().nullable().optional(),
  initialDays: z.coerce.number().int().min(1).max(90).optional(),
  initialDailyLimit: z.coerce.number().int().min(1).max(200).optional(),
  initialIncreasePerDay: z.coerce.boolean().optional(),
  postInitialDailyLimit: z.coerce.number().int().min(1).max(500).optional(),
  postInitialIncreasePerDay: z.coerce.boolean().optional(),
  weekdaysOnly: z.coerce.boolean().optional(),
  readEmulation: z.coerce.boolean().optional(),
  warmCustomTrackingDomain: z.coerce.boolean().optional(),
  openRate: z.coerce.number().int().min(1).max(100).optional(),
  spamProtection: z.coerce.number().int().min(1).max(100).optional(),
  markImportant: z.coerce.number().int().min(1).max(100).optional(),
});

export type CreateWarmupStrategyInput = z.infer<typeof createWarmupStrategySchema>;
export type UpdateWarmupStrategyInput = z.infer<typeof updateWarmupStrategySchema>;
