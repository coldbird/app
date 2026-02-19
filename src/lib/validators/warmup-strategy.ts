import { z } from "zod";
import { idSchema } from "./shared";

// ─── Warmup Strategy Validators ─────────────────────────────────────────────

export const createWarmupStrategySchema = z.object({
  name: z.string().min(1, "Name is required.").max(100),
  isDefault: z.coerce.boolean().optional().default(false),
  customerId: z.string().optional(),
  dailyWarmupLimit: z.coerce.number().int().min(1).max(200).optional().default(20),
  incrementPerDay: z.coerce.number().int().min(0).max(10).optional().default(0),
  disableSlowRamp: z.coerce.boolean().optional().default(true),
  weekdaysOnly: z.coerce.boolean().optional().default(false),
  readEmulation: z.coerce.boolean().optional().default(true),
  warmCustomTrackingDomain: z.coerce.boolean().optional().default(false),
  openRate: z.coerce.number().int().min(1).max(100).optional().default(87),
  replyRate: z.coerce.number().int().min(1).max(100).optional().default(87),
  spamProtection: z.coerce.number().int().min(1).max(100).optional().default(100),
  markImportant: z.coerce.number().int().min(1).max(100).optional().default(36),
  tagIds: z.array(z.string()).optional().default([]),
});

export const updateWarmupStrategySchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(100).optional(),
  isDefault: z.coerce.boolean().optional(),
  customerId: z.string().nullable().optional(),
  dailyWarmupLimit: z.coerce.number().int().min(1).max(200).optional(),
  incrementPerDay: z.coerce.number().int().min(0).max(10).optional(),
  disableSlowRamp: z.coerce.boolean().optional(),
  weekdaysOnly: z.coerce.boolean().optional(),
  readEmulation: z.coerce.boolean().optional(),
  warmCustomTrackingDomain: z.coerce.boolean().optional(),
  openRate: z.coerce.number().int().min(1).max(100).optional(),
  replyRate: z.coerce.number().int().min(1).max(100).optional(),
  spamProtection: z.coerce.number().int().min(1).max(100).optional(),
  markImportant: z.coerce.number().int().min(1).max(100).optional(),
  tagIds: z.array(z.string()).optional(),
});

export type CreateWarmupStrategyInput = z.infer<typeof createWarmupStrategySchema>;
export type UpdateWarmupStrategyInput = z.infer<typeof updateWarmupStrategySchema>;
