"use server";

import type { ActionResult } from "@/types";
import type {
  UserBillingRow,
  BillingProfileData,
  MonthlyBillSummary,
  MonthlyBillDetail,
  BackfillBillsResult,
} from "@/types/billing.types";
import { billingProfileSchema } from "@/lib/validators/billing";
import { withValidation } from "@/actions/helpers";
import {
  listUsersForBilling,
  getBillingProfileData,
  saveBillingProfile,
  sendBillingPaymentDetails,
} from "@/services/billing.service";
import {
  listBillsForUser,
  getBillDetail,
  generateBillForUser,
  backfillMissingBills,
  applyBillDiscounts,
} from "@/services/billing-run.service";
import {
  generateInvoice,
  getInvoiceDownloadUrl,
} from "@/services/invoice.service";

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

export async function listBillsForUserAction(
  userId: string,
): Promise<ActionResult<MonthlyBillSummary[]>> {
  return listBillsForUser(userId);
}

export async function getBillDetailAction(
  billId: string,
): Promise<ActionResult<MonthlyBillDetail>> {
  return getBillDetail(billId);
}

export async function triggerBillGenerationAction(
  userId: string,
): Promise<ActionResult<MonthlyBillSummary>> {
  return generateBillForUser(userId);
}

export async function backfillMissingBillsAction(
  userId: string,
  fromDateIso?: string,
): Promise<ActionResult<BackfillBillsResult>> {
  const fromDate = fromDateIso ? new Date(fromDateIso) : undefined;
  return backfillMissingBills(userId, fromDate);
}

export async function applyBillDiscountsAction(
  billId: string,
  mailboxDiscount: number,
  vaDiscount: number,
  placementDiscount: number,
  discountNote?: string,
): Promise<ActionResult<MonthlyBillDetail>> {
  return applyBillDiscounts(billId, {
    mailboxDiscount,
    vaDiscount,
    placementDiscount,
    discountNote: discountNote ?? null,
  });
}

export async function generateInvoiceAction(
  billId: string,
): Promise<ActionResult<{ invoiceNumber: string; downloadUrl: string }>> {
  return generateInvoice(billId);
}

export async function getInvoiceDownloadUrlAction(
  billId: string,
): Promise<ActionResult<string>> {
  return getInvoiceDownloadUrl(billId);
}

export async function sendBillingPaymentDetailsAction(
  userId: string,
): Promise<ActionResult> {
  return sendBillingPaymentDetails(userId);
}
