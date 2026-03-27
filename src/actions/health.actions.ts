"use server";

import type { ActionResult } from "@/types";
import type {
  HealthSettingsData,
  HealthAnalyticsData,
  MailboxDiagnosis,
  ProviderMetrics,
  HealthCustomerOption,
  HealthProfileOption,
  HealthDomainOption,
  HealthMailboxOption,
} from "@/types/health.types";
import { withAuth, withAuthValidation, withValidation } from "@/actions/helpers";
import {
  suspendMailboxSchema,
  recoverMailboxSchema,
  suspendDomainSchema,
  runHealthCheckSchema,
  getHealthSnapshotsSchema,
  updateHealthSettingsSchema,
  healthAnalyticsSchema,
  espDeliverabilityFilterSchema,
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
  getHealthAnalytics,
  getCustomerOptionsForUser,
  getProfileOptionsForUser,
  getDomainOptionsForUser,
  getMailboxOptionsForUser,
} from "@/services/health-dashboard.service";
import { diagnoseDegradedMailboxes } from "@/services/health-diagnosis.service";
import { getProviderComparison } from "@/services/health-provider.service";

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

// ─── Analytics ──────────────────────────────────────────────────────────

export async function getHealthAnalyticsAction(
  rawData: unknown,
): Promise<ActionResult<HealthAnalyticsData>> {
  return withAuthValidation(healthAnalyticsSchema, rawData, async (data, userId) => {
    const analytics = await getHealthAnalytics(userId, {
      granularity: data.granularity,
      from: data.from,
      to: data.to,
      customerId: data.customerId,
      profileId: data.profileId,
      domainId: data.domainId,
      mailboxId: data.mailboxId,
    });
    return { success: true, data: analytics };
  });
}

// ─── Customer Options ─────────────────────────────────────────────────────

export async function getCustomerOptionsAction(): Promise<
  ActionResult<readonly HealthCustomerOption[]>
> {
  return withAuth(async (userId) => {
    const options = await getCustomerOptionsForUser(userId);
    return { success: true, data: options };
  });
}

// ─── Profile Options ──────────────────────────────────────────────────────

export async function getProfileOptionsAction(
  rawData?: { customerId?: string },
): Promise<ActionResult<readonly HealthProfileOption[]>> {
  return withAuth(async (userId) => {
    const options = await getProfileOptionsForUser(userId, rawData?.customerId);
    return { success: true, data: options };
  });
}

// ─── Domain Options ───────────────────────────────────────────────────────

export async function getDomainOptionsAction(
  rawData?: { customerId?: string },
): Promise<ActionResult<readonly HealthDomainOption[]>> {
  return withAuth(async (userId) => {
    const options = await getDomainOptionsForUser(userId, rawData?.customerId);
    return { success: true, data: options };
  });
}

// ─── Mailbox Options ─────────────────────────────────────────────────────

export async function getMailboxOptionsAction(
  rawData?: { domainId?: string; customerId?: string; profileId?: string },
): Promise<ActionResult<readonly HealthMailboxOption[]>> {
  return withAuth(async (userId) => {
    const options = await getMailboxOptionsForUser(
      userId,
      rawData?.domainId,
      rawData?.customerId,
      rawData?.profileId,
    );
    return { success: true, data: options };
  });
}

// ─── Diagnosis ──────────────────────────────────────────────────────────

export async function getDiagnosisAction(): Promise<
  ActionResult<readonly MailboxDiagnosis[]>
> {
  return withAuth(async (userId) => {
    const diagnoses = await diagnoseDegradedMailboxes(userId);
    return { success: true, data: diagnoses };
  });
}

// ─── Provider Comparison ────────────────────────────────────────────────

export async function getProviderComparisonAction(
  rawData: unknown = {},
): Promise<ActionResult<readonly ProviderMetrics[]>> {
  return withAuthValidation(espDeliverabilityFilterSchema, rawData, async (data, userId) => {
    const metrics = await getProviderComparison(userId, {
      customerId: data.customerId,
      profileId: data.profileId,
      domainId: data.domainId,
      mailboxId: data.mailboxId,
    });
    return { success: true, data: metrics };
  });
}
