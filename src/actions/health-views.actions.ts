"use server";

import type { ActionResult } from "@/types";
import type {
  HeatmapCell,
  AllMailboxHealthItem,
  SparklinePoint,
} from "@/types/health.types";
import { withAuth } from "@/actions/helpers";
import { getSparklines, getHeatmap, getAllMailboxesHealth } from "@/services/health-views.service";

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
