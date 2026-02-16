"use server";

import type { ActionResult } from "@/types";
import type {
  HeatmapCell,
  AllMailboxHealthItem,
  SparklinePoint,
  PaginatedMailboxHealth,
} from "@/types/health.types";
import { withAuth, withAuthValidation } from "@/actions/helpers";
import { getSparklines, getHeatmap, getAllMailboxesHealth, getMailboxesHealthPaginated } from "@/services/health-views.service";
import { allMailboxesFilterSchema } from "@/lib/validators/health";

// ─── Sparklines ─────────────────────────────────────────────────────────

export async function getSparklinesAction(
  mailboxIds: readonly string[],
): Promise<ActionResult<Record<string, readonly SparklinePoint[]>>> {
  return withAuth(async () => {
    const sparklineMap = await getSparklines(mailboxIds);
    const data = Object.fromEntries(sparklineMap);
    return { success: true, data };
  });
}

// ─── Heatmap ────────────────────────────────────────────────────────────

export async function getHeatmapAction(): Promise<
  ActionResult<readonly HeatmapCell[]>
> {
  return withAuth(async (userId) => {
    const data = await getHeatmap(userId);
    return { success: true, data };
  });
}

// ─── All Mailboxes ──────────────────────────────────────────────────────

export async function getAllMailboxesAction(): Promise<
  ActionResult<readonly AllMailboxHealthItem[]>
> {
  return withAuth(async (userId) => {
    const data = await getAllMailboxesHealth(userId);
    return { success: true, data };
  });
}

// ─── Paginated All Mailboxes ────────────────────────────────────────────

export async function getMailboxesHealthPaginatedAction(
  rawData: unknown,
): Promise<ActionResult<PaginatedMailboxHealth>> {
  return withAuthValidation(allMailboxesFilterSchema, rawData, async (data, userId) => {
    const result = await getMailboxesHealthPaginated(userId, data);
    return { success: true, data: result };
  });
}
