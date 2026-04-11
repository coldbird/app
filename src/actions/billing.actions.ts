"use server";

import type { ActionResult } from "@/types";
import type { UserBillingRow, BillingProfileData } from "@/types/billing.types";
import { billingProfileSchema } from "@/lib/validators/billing";
import { withValidation } from "@/actions/helpers";
import {
  listUsersForBilling,
  getBillingProfileData,
  saveBillingProfile,
} from "@/services/billing.service";

export async function listUsersForBillingAction(): Promise<ActionResult<UserBillingRow[]>> {
  return listUsersForBilling();
}

export async function getBillingProfileAction(
  userId: string,
): Promise<ActionResult<BillingProfileData>> {
  return getBillingProfileData(userId);
}

export async function upsertBillingProfileAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = Object.fromEntries(formData.entries());
  return withValidation(billingProfileSchema, raw, (data) =>
    saveBillingProfile(data.userId, data),
  );
}
