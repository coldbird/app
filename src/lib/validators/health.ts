import { z } from "zod";
import { idSchema } from "./shared";

export const suspendMailboxSchema = z.object({
  mailboxId: idSchema,
});

export const recoverMailboxSchema = z.object({
  mailboxId: idSchema,
});

export const suspendDomainSchema = z.object({
  domainId: idSchema,
});

export const runHealthCheckSchema = z.object({
  mailboxId: idSchema.optional(),
});

export const getHealthSnapshotsSchema = z.object({
  mailboxId: idSchema,
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
});

export const healthDashboardFilterSchema = z.object({
  domainId: z.string().optional(),
  status: z
    .enum(["all", "degraded", "healthy"] as const)
    .optional()
    .default("all"),
});

export type SuspendMailboxInput = z.infer<typeof suspendMailboxSchema>;
export type RecoverMailboxInput = z.infer<typeof recoverMailboxSchema>;
export type SuspendDomainInput = z.infer<typeof suspendDomainSchema>;
export type RunHealthCheckInput = z.infer<typeof runHealthCheckSchema>;
export type GetHealthSnapshotsInput = z.infer<typeof getHealthSnapshotsSchema>;
export type HealthDashboardFilterInput = z.infer<typeof healthDashboardFilterSchema>;

export const updateHealthSettingsSchema = z.object({
  autoSuspend: z.boolean(),
  inboxRateThreshold: z.number().min(0.5).max(1),
  domainDegradationRatio: z.number().min(0.1).max(1),
});

export type UpdateHealthSettingsInput = z.infer<typeof updateHealthSettingsSchema>;

export const healthAnalyticsSchema = z.object({
  granularity: z.enum(["day", "week", "month"] as const).optional().default("day"),
  from: z.string().optional(),
  to: z.string().optional(),
  customerId: z.string().optional(),
  profileId: z.string().optional(),
  domainId: z.string().optional(),
  mailboxId: z.string().optional(),
});

export type HealthAnalyticsInput = z.infer<typeof healthAnalyticsSchema>;

export const espDeliverabilityFilterSchema = z.object({
  customerId: z.string().optional(),
  profileId: z.string().optional(),
  domainId: z.string().optional(),
  mailboxId: z.string().optional(),
});

export type EspDeliverabilityFilterInput = z.infer<typeof espDeliverabilityFilterSchema>;

export const allMailboxesFilterSchema = z.object({
  search: z.string().optional(),
  customerId: z.string().optional(),
  profileId: z.string().optional(),
  domainId: z.string().optional(),
  provider: z.string().optional(),
  status: z.enum(["all", "degraded", "healthy"] as const).optional().default("all"),
  warmupDaysMin: z.number().int().min(0).optional(),
  warmupDaysMax: z.number().int().min(0).optional(),
  page: z.number().int().min(1).optional().default(1),
});

export type AllMailboxesFilterInput = z.infer<typeof allMailboxesFilterSchema>;
