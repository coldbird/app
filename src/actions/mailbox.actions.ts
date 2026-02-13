"use server";

import type { ActionResult } from "@/types";
import { MailboxStatus } from "@/prisma/enums";
import {
  createMailboxSchema,
  updateMailboxStatusSchema,
} from "@/lib/validators/mailbox";
import {
  listMailboxes,
  getMailbox,
  addMailbox,
  changeMailboxStatus,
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

export async function deleteMailboxAction(id: string): Promise<ActionResult> {
  return removeMailbox(id);
}

export async function bulkUpdateMailboxStatusAction(
  ids: string[],
  status: string,
): Promise<ActionResult> {
  if (!ids.length) {
    return { success: false, error: "No mailboxes selected." };
  }
  const validStatuses = Object.values(MailboxStatus);
  if (!validStatuses.includes(status as MailboxStatus)) {
    return { success: false, error: "Invalid mailbox status." };
  }
  return bulkChangeMailboxStatus(ids, status as MailboxStatus);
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
): Promise<ActionResult<{ exists: boolean }>> {
  const existing = await findMailboxByEmail(emailAddress);
  return { success: true, data: { exists: !!existing } };
}
