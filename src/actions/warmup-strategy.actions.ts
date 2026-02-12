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
} from "@/services/warmup-strategy.service";
import { withValidation } from "@/actions/helpers";

export async function createWarmupStrategyAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    isDefault: formData.get("isDefault") === "true",
    customerId: formData.get("customerId") || undefined,
    initialDays: formData.get("initialDays"),
    initialDailyLimit: formData.get("initialDailyLimit"),
    initialIncreasePerDay: formData.get("initialIncreasePerDay") === "true",
    postInitialDailyLimit: formData.get("postInitialDailyLimit"),
    postInitialIncreasePerDay: formData.get("postInitialIncreasePerDay") === "true",
    weekdaysOnly: formData.get("weekdaysOnly") === "true",
    readEmulation: formData.get("readEmulation") === "true",
    warmCustomTrackingDomain: formData.get("warmCustomTrackingDomain") === "true",
    openRate: formData.get("openRate"),
    spamProtection: formData.get("spamProtection"),
    markImportant: formData.get("markImportant"),
  };

  return withValidation(createWarmupStrategySchema, raw, (data) => addWarmupStrategy(data));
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
    initialDays: formData.get("initialDays") || undefined,
    initialDailyLimit: formData.get("initialDailyLimit") || undefined,
    initialIncreasePerDay: formData.has("initialIncreasePerDay")
      ? formData.get("initialIncreasePerDay") === "true"
      : undefined,
    postInitialDailyLimit: formData.get("postInitialDailyLimit") || undefined,
    postInitialIncreasePerDay: formData.has("postInitialIncreasePerDay")
      ? formData.get("postInitialIncreasePerDay") === "true"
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
    spamProtection: formData.get("spamProtection") || undefined,
    markImportant: formData.get("markImportant") || undefined,
  };

  return withValidation(updateWarmupStrategySchema, raw, (data) =>
    editWarmupStrategy(data.id, {
      name: data.name,
      isDefault: data.isDefault,
      customerId: data.customerId,
      initialDays: data.initialDays,
      initialDailyLimit: data.initialDailyLimit,
      initialIncreasePerDay: data.initialIncreasePerDay,
      postInitialDailyLimit: data.postInitialDailyLimit,
      postInitialIncreasePerDay: data.postInitialIncreasePerDay,
      weekdaysOnly: data.weekdaysOnly,
      readEmulation: data.readEmulation,
      warmCustomTrackingDomain: data.warmCustomTrackingDomain,
      openRate: data.openRate,
      spamProtection: data.spamProtection,
      markImportant: data.markImportant,
    }),
  );
}

export async function deleteWarmupStrategyAction(id: string): Promise<ActionResult> {
  return removeWarmupStrategy(id);
}
