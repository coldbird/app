import type { AllMailboxHealthItem, HeatmapCell, SparklinePoint } from "@/types/health.types";
import {
  getSparklineData,
  getHeatmapData,
  findAllMailboxesWithHealth,
} from "@/repositories/health-views.repository";

// ─── Sparklines ─────────────────────────────────────────────────────────

export async function getSparklines(
  mailboxIds: readonly string[],
): Promise<Map<string, SparklinePoint[]>> {
  return getSparklineData(mailboxIds);
}

// ─── Heatmap ────────────────────────────────────────────────────────────

export async function getHeatmap(userId: string): Promise<HeatmapCell[]> {
  return getHeatmapData(userId, 14);
}

// ─── All Mailboxes ──────────────────────────────────────────────────────

export async function getAllMailboxesHealth(
  userId: string,
): Promise<readonly AllMailboxHealthItem[]> {
  const mailboxes = await findAllMailboxesWithHealth(userId);
  const ids = mailboxes.map((m) => m.id);
  const sparklines = await getSparklineData(ids);

  return mailboxes.map((m) => ({
    id: m.id,
    emailAddress: m.emailAddress,
    healthScore: m.healthScore,
    isDegraded: m.isDegraded,
    lastHealthCheck: m.lastHealthCheck?.toISOString() ?? null,
    domainName: m.domain.name,
    provider: m.sequencerMailboxes[0]?.sequencer.type ?? null,
    warmupStartedAt: m.sequencerMailboxes[0]?.warmupStartedAt?.toISOString() ?? null,
    accountStatus: m.healthSnapshots[0]?.accountStatus ?? null,
    sparkline: sparklines.get(m.id) ?? [],
  }));
}
