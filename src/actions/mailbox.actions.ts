"use server";

import type { ActionResult } from "@/types";
import {
  createMailboxSchema,
  updateMailboxStatusSchema,
  updateMailboxInstantlySchema,
} from "@/lib/validators/domain";
import {
  listMailboxes,
  getMailbox,
  addMailbox,
  changeMailboxStatus,
  toggleMailboxInstantly,
  removeMailbox,
  bulkChangeMailboxStatus,
} from "@/services/mailbox.service";

function extractFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const field = issue.path[0]?.toString();
    if (field) {
      fieldErrors[field] = fieldErrors[field] || [];
      fieldErrors[field].push(issue.message);
    }
  }
  return fieldErrors;
}

export async function listMailboxesAction(): Promise<ActionResult<unknown>> {
  return listMailboxes();
}

export async function getMailboxAction(id: string): Promise<ActionResult<unknown>> {
  return getMailbox(id);
}

export async function createMailboxAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    emailAddress: formData.get("emailAddress"),
    provider: formData.get("provider"),
    domainId: formData.get("domainId"),
    virtualProfileId: formData.get("virtualProfileId"),
    smtpHost: formData.get("smtpHost"),
    smtpPort: formData.get("smtpPort") ? Number(formData.get("smtpPort")) : undefined,
    smtpUsername: formData.get("smtpUsername"),
    smtpPassword: formData.get("smtpPassword"),
  };

  const parsed = createMailboxSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return addMailbox({
    emailAddress: parsed.data.emailAddress,
    provider: parsed.data.provider,
    domainId: parsed.data.domainId,
    virtualProfileId: parsed.data.virtualProfileId,
    smtpHost: parsed.data.smtpHost || undefined,
    smtpPort: parsed.data.smtpPort,
    smtpUsername: parsed.data.smtpUsername || undefined,
    smtpPassword: parsed.data.smtpPassword || undefined,
  });
}

export async function updateMailboxStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  const parsed = updateMailboxStatusSchema.safeParse({ id, status });
  if (!parsed.success) {
    return { success: false, error: "Invalid status." };
  }
  return changeMailboxStatus(parsed.data.id, parsed.data.status);
}

export async function toggleMailboxInstantlyAction(
  id: string,
  instantlyLinked: boolean,
): Promise<ActionResult> {
  const parsed = updateMailboxInstantlySchema.safeParse({ id, instantlyLinked });
  if (!parsed.success) {
    return { success: false, error: "Invalid input." };
  }
  return toggleMailboxInstantly(parsed.data.id, parsed.data.instantlyLinked);
}

export async function deleteMailboxAction(id: string): Promise<ActionResult> {
  return removeMailbox(id);
}

export async function bulkUpdateMailboxStatusAction(
  ids: string[],
  status: string,
): Promise<ActionResult> {
  return bulkChangeMailboxStatus(ids, status);
}
