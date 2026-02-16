import type { AllMailboxHealthItem, HeatmapCell, SparklinePoint, PaginatedMailboxHealth, AllMailboxesFilters } from "@/types/health.types";
import {
  getSparklineData,
  getHeatmapData,
  findAllMailboxesWithHealth,
  findMailboxesHealthPaginated,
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

// ─── Shared Mapping ─────────────────────────────────────────────────────

interface MailboxWithRelations {
  readonly id: string;
  readonly emailAddress: string;
  readonly healthScore: number | null;
  readonly isDegraded: boolean;
  readonly lastHealthCheck: Date | null;
  readonly domain: { readonly name: string };
  readonly sequencerMailboxes: readonly {
    readonly warmupStartedAt: Date | null;
    readonly sequencer: { readonly type: string };
  }[];
  readonly healthSnapshots: readonly { readonly accountStatus: string | null }[];
}

function toHealthItem(
  m: MailboxWithRelations,
  sparklines: Map<string, SparklinePoint[]>,
): AllMailboxHealthItem {
  return {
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
  };
}

// ─── All Mailboxes ──────────────────────────────────────────────────────

export async function getAllMailboxesHealth(
  userId: string,
): Promise<readonly AllMailboxHealthItem[]> {
  const mailboxes = await findAllMailboxesWithHealth(userId);
  const ids = mailboxes.map((m) => m.id);
  const sparklines = await getSparklineData(ids);

  return mailboxes.map((m) => toHealthItem(m, sparklines));
}

// ─── Paginated All Mailboxes ────────────────────────────────────────────

export async function getMailboxesHealthPaginated(
  userId: string,
  filters: AllMailboxesFilters,
): Promise<PaginatedMailboxHealth> {
  const result = await findMailboxesHealthPaginated({ userId, ...filters });
  const ids = result.items.map((m) => m.id);
  const sparklines = await getSparklineData(ids);

  return {
    items: result.items.map((m) => toHealthItem(m, sparklines)),
    total: result.total,
    page: result.page,
    pageSize: result.pageSize,
    hasMore: result.page * result.pageSize < result.total,
  };
}
