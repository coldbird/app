import type { HealthSettingsData } from "@/types/health.types";
import {
  getHealthSummary,
  findDegradedMailboxes,
  findDegradedDomains,
  findHealthSnapshots,
} from "@/repositories/health.repository";
import {
  findHealthSettingsByUserId,
  upsertHealthSettings,
} from "@/repositories/health-settings.repository";
import { HEALTH_CONSTANTS } from "@/services/health-check.service";

// ─── Dashboard ──────────────────────────────────────────────────────────

export async function getHealthDashboard(userId?: string) {
  const [summary, degradedMailboxes, degradedDomains] = await Promise.all([
    getHealthSummary(userId),
    findDegradedMailboxes(userId),
    findDegradedDomains(userId),
  ]);

  return { summary, degradedMailboxes, degradedDomains };
}

// ─── History ────────────────────────────────────────────────────────────

export async function getMailboxHealthHistory(
  mailboxId: string,
  filters?: { from?: Date; to?: Date },
) {
  return findHealthSnapshots(mailboxId, filters);
}

// ─── Settings ───────────────────────────────────────────────────────────

export async function getHealthSettings(userId: string): Promise<HealthSettingsData> {
  const settings = await findHealthSettingsByUserId(userId);
  return settings ?? {
    autoSuspend: false,
    inboxRateThreshold: HEALTH_CONSTANTS.INBOX_RATE_THRESHOLD,
    domainDegradationRatio: HEALTH_CONSTANTS.DOMAIN_DEGRADED_RATIO,
  };
}

export async function updateHealthSettings(
  userId: string,
  data: HealthSettingsData,
): Promise<void> {
  await upsertHealthSettings(userId, data);
}
