"use server";

import type { ActionResult } from "@/types";
import {
  createMailboxSchema,
  updateMailboxStatusSchema,
  updateMailboxInstantlySchema,
} from "@/lib/validators/mailbox";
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
import { withValidation } from "@/actions/helpers";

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

  return withValidation(createMailboxSchema, raw, (data) =>
    addMailbox({
      emailAddress: data.emailAddress,
      password: data.password,
      provider: data.provider,
      domainId: data.domainId,
      virtualProfileId: data.virtualProfileId,
      isAdmin: data.isAdmin,
    }),
  );
}

export async function updateMailboxStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  return withValidation(updateMailboxStatusSchema, { id, status }, (data) =>
    changeMailboxStatus(data.id, data.status),
  );
}

export async function toggleMailboxInstantlyAction(
  id: string,
  instantlyLinked: boolean,
): Promise<ActionResult> {
  return withValidation(updateMailboxInstantlySchema, { id, instantlyLinked }, (data) =>
    toggleMailboxInstantly(data.id, data.instantlyLinked),
  );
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
