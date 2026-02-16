"use server";

import type { ActionResult } from "@/types";
import type { HealthSettingsData } from "@/types/health.types";
import { withAuth, withAuthValidation, withValidation } from "@/actions/helpers";
import {
  suspendMailboxSchema,
  recoverMailboxSchema,
  suspendDomainSchema,
  runHealthCheckSchema,
  getHealthSnapshotsSchema,
  updateHealthSettingsSchema,
} from "@/lib/validators/health";
import { runHealthCheck, runSingleMailboxCheck } from "@/services/health-check.service";
import {
  suspendMailbox,
  recoverMailbox,
  suspendDomain,
  customerSuspendMailbox,
} from "@/services/health-suspend.service";
import {
  getHealthDashboard,
  getMailboxHealthHistory,
  getHealthSettings,
  updateHealthSettings,
} from "@/services/health-dashboard.service";

// ─── Customer Actions ───────────────────────────────────────────────────

export async function getHealthDashboardAction(): Promise<
  ActionResult<Awaited<ReturnType<typeof getHealthDashboard>>>
> {
  return withAuth(async (userId) => {
    const data = await getHealthDashboard(userId);
    return { success: true, data };
  });
}

export async function getMailboxHealthHistoryAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult<Awaited<ReturnType<typeof getMailboxHealthHistory>>>> {
  return withAuthValidation(
    getHealthSnapshotsSchema,
    {
      mailboxId: formData.get("mailboxId"),
      from: formData.get("from") || undefined,
      to: formData.get("to") || undefined,
    },
    async (data) => {
      const snapshots = await getMailboxHealthHistory(data.mailboxId, {
        from: data.from,
        to: data.to,
      });
      return { success: true, data: snapshots };
    },
  );
}

export async function customerSuspendMailboxAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(suspendMailboxSchema, rawData, async (data, userId) => {
    return customerSuspendMailbox(data.mailboxId, userId);
  });
}

export async function getHealthSettingsAction(): Promise<
  ActionResult<HealthSettingsData>
> {
  return withAuth(async (userId) => {
    const settings = await getHealthSettings(userId);
    return { success: true, data: settings };
  });
}

export async function updateHealthSettingsAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withAuthValidation(updateHealthSettingsSchema, rawData, async (data, userId) => {
    await updateHealthSettings(userId, data);
    return { success: true };
  });
}

// ─── Admin Actions ──────────────────────────────────────────────────────

export async function getAdminHealthDashboardAction(): Promise<
  ActionResult<Awaited<ReturnType<typeof getHealthDashboard>>>
> {
  return withAuth(async () => {
    const data = await getHealthDashboard();
    return { success: true, data };
  });
}

export async function runManualHealthCheckAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withValidation(runHealthCheckSchema, rawData, async (data) => {
    if (data.mailboxId) {
      return runSingleMailboxCheck(data.mailboxId);
    }
    const result = await runHealthCheck();
    if (!result.success) return { success: false, error: result.error };
    return { success: true };
  });
}

export async function suspendMailboxAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withValidation(suspendMailboxSchema, rawData, async (data) => {
    return suspendMailbox(data.mailboxId);
  });
}

export async function recoverMailboxAction(
  rawData: unknown,
): Promise<ActionResult> {
  return withValidation(recoverMailboxSchema, rawData, async (data) => {
    return recoverMailbox(data.mailboxId);
  });
}

export async function suspendDomainAction(
  rawData: unknown,
): Promise<ActionResult<{ count: number }>> {
  return withValidation(suspendDomainSchema, rawData, async (data) => {
    return suspendDomain(data.domainId);
  });
}

export async function getDegradedMailboxesAction(): Promise<
  ActionResult<Awaited<ReturnType<typeof getHealthDashboard>>["degradedMailboxes"]>
> {
  return withAuth(async () => {
    const { degradedMailboxes } = await getHealthDashboard();
    return { success: true, data: degradedMailboxes };
  });
}
