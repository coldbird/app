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
import { findMailboxByEmail } from "@/repositories/mailbox.repository";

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
    password: formData.get("password"),
    provider: formData.get("provider"),
    domainId: formData.get("domainId"),
    virtualProfileId: formData.get("virtualProfileId"),
    isAdmin: formData.get("isAdmin") === "true",
  };

  const parsed = createMailboxSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return addMailbox({
    emailAddress: parsed.data.emailAddress,
    password: parsed.data.password,
    provider: parsed.data.provider,
    domainId: parsed.data.domainId,
    virtualProfileId: parsed.data.virtualProfileId,
    isAdmin: parsed.data.isAdmin,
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

export async function checkMailboxUsernameAction(
  username: string,
  domainName: string,
): Promise<ActionResult<{ exists: boolean }>> {
  if (!username || !domainName) {
    return { success: true, data: { exists: false } };
  }
  const emailAddress = `${username}@${domainName}`;
  const existing = await findMailboxByEmail(emailAddress);
  return { success: true, data: { exists: !!existing } };
}

export async function checkEmailExistsAction(
  emailAddress: string,
): Promise<{ exists: boolean }> {
  const existing = await findMailboxByEmail(emailAddress);
  return { exists: !!existing };
}
