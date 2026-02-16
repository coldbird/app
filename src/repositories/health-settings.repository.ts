import { prisma } from "@/lib/db";
import type { HealthSettingsData } from "@/types/health.types";

// ─── Queries ────────────────────────────────────────────────────────────

export async function findHealthSettingsByUserId(userId: string) {
  return prisma.healthSettings.findUnique({
    where: { userId },
  });
}

// ─── Upsert ─────────────────────────────────────────────────────────────

export async function upsertHealthSettings(userId: string, data: HealthSettingsData) {
  return prisma.healthSettings.upsert({
    where: { userId },
    create: {
      userId,
      autoSuspend: data.autoSuspend,
      inboxRateThreshold: data.inboxRateThreshold,
      domainDegradationRatio: data.domainDegradationRatio,
    },
    update: {
      autoSuspend: data.autoSuspend,
      inboxRateThreshold: data.inboxRateThreshold,
      domainDegradationRatio: data.domainDegradationRatio,
    },
  });
}

// ─── Bulk fetch for cron (all users with settings) ──────────────────────

export async function findAllHealthSettings() {
  return prisma.healthSettings.findMany();
}
