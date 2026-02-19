"use server";

import type { ActionResult } from "@/types";
import {
  createWarmupStrategySchema,
  updateWarmupStrategySchema,
} from "@/lib/validators/warmup-strategy";
import {
  addWarmupStrategy,
  editWarmupStrategy,
  removeWarmupStrategy,
  pushStrategyToAllMailboxes,
  getStrategyMailboxLinks,
  pushStrategyToSingleLink,
} from "@/services/warmup-strategy.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function createWarmupStrategyAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    isDefault: formData.get("isDefault") === "true",
    customerId: formData.get("customerId") || undefined,
    dailyWarmupLimit: formData.get("dailyWarmupLimit"),
    incrementPerDay: formData.get("incrementPerDay"),
    disableSlowRamp: formData.get("disableSlowRamp") === "true",
    weekdaysOnly: formData.get("weekdaysOnly") === "true",
    readEmulation: formData.get("readEmulation") === "true",
    warmCustomTrackingDomain: formData.get("warmCustomTrackingDomain") === "true",
    openRate: formData.get("openRate"),
    replyRate: formData.get("replyRate"),
    spamProtection: formData.get("spamProtection"),
    markImportant: formData.get("markImportant"),
    tagIds: JSON.parse(formData.get("tagIds") as string || '[]'),
  };

  return withAuthValidation(createWarmupStrategySchema, raw, (data, userId) =>
    addWarmupStrategy(userId, data),
  );
}

export async function updateWarmupStrategyAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    name: formData.get("name") || undefined,
    isDefault: formData.has("isDefault") ? formData.get("isDefault") === "true" : undefined,
    customerId: formData.get("customerId") || undefined,
    dailyWarmupLimit: formData.get("dailyWarmupLimit") || undefined,
    incrementPerDay: formData.get("incrementPerDay") ?? undefined,
    disableSlowRamp: formData.has("disableSlowRamp")
      ? formData.get("disableSlowRamp") === "true"
      : undefined,
    weekdaysOnly: formData.has("weekdaysOnly")
      ? formData.get("weekdaysOnly") === "true"
      : undefined,
    readEmulation: formData.has("readEmulation")
      ? formData.get("readEmulation") === "true"
      : undefined,
    warmCustomTrackingDomain: formData.has("warmCustomTrackingDomain")
      ? formData.get("warmCustomTrackingDomain") === "true"
      : undefined,
    openRate: formData.get("openRate") || undefined,
    replyRate: formData.get("replyRate") || undefined,
    spamProtection: formData.get("spamProtection") || undefined,
    markImportant: formData.get("markImportant") || undefined,
    tagIds: formData.has("tagIds")
      ? JSON.parse(formData.get("tagIds") as string || '[]')
      : undefined,
  };

  return withAuthValidation(updateWarmupStrategySchema, raw, (data, userId) =>
    editWarmupStrategy(data.id, userId, {
      name: data.name,
      isDefault: data.isDefault,
      customerId: data.customerId,
      dailyWarmupLimit: data.dailyWarmupLimit,
      incrementPerDay: data.incrementPerDay,
      disableSlowRamp: data.disableSlowRamp,
      weekdaysOnly: data.weekdaysOnly,
      readEmulation: data.readEmulation,
      warmCustomTrackingDomain: data.warmCustomTrackingDomain,
      openRate: data.openRate,
      replyRate: data.replyRate,
      spamProtection: data.spamProtection,
      markImportant: data.markImportant,
      tagIds: data.tagIds,
    }),
  );
}

export async function deleteWarmupStrategyAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeWarmupStrategy(id, userId));
}

export async function applyStrategyToAllMailboxesAction(
  strategyId: string,
): Promise<ActionResult<{ updated: number; failed: number }>> {
  return withAuth((userId) => pushStrategyToAllMailboxes(strategyId, userId));
}

export async function getStrategyMailboxLinksAction(
  strategyId: string,
): Promise<ActionResult<Array<{ linkId: string; emailAddress: string; sequencerType: string }>>> {
  return withAuth((userId) => getStrategyMailboxLinks(strategyId, userId));
}

export async function applyStrategyToSingleMailboxAction(
  strategyId: string,
  linkId: string,
): Promise<ActionResult> {
  return withAuth((userId) => pushStrategyToSingleLink(strategyId, linkId, userId));
}
