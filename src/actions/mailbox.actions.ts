"use server";

import type { ActionResult } from "@/types";
import { MailboxStatus } from "@/prisma/enums";
import {
  createMailboxSchema,
  updateMailboxStatusSchema,
  updateMailboxPasswordSchema,
  updateMailboxProviderSchema,
} from "@/lib/validators/mailbox";
import {
  listMailboxes,
  getMailbox,
  addMailbox,
  changeMailboxPassword,
  changeMailboxProvider,
  changeMailboxStatus,
  removeMailbox,
  bulkChangeMailboxStatus,
} from "@/services/mailbox.service";
import { findMailboxByEmail, findMailboxById } from "@/repositories/mailbox.repository";
import { verifyMailboxCredentials } from "@/services/mail-verify.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function listMailboxesAction(): Promise<ActionResult<unknown>> {
  return withAuth((userId) => listMailboxes(userId));
}

export async function getMailboxAction(id: string): Promise<ActionResult<unknown>> {
  return withAuth((userId) => getMailbox(id, userId));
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

  return withAuthValidation(createMailboxSchema, raw, (data, userId) =>
    addMailbox(userId, {
      emailAddress: data.emailAddress,
      password: data.password,
      provider: data.provider,
      domainId: data.domainId,
      virtualProfileId: data.virtualProfileId,
      isAdmin: data.isAdmin,
    }),
  );
}

export async function updateMailboxPasswordAction(
  id: string,
  password: string,
): Promise<ActionResult> {
  return withAuthValidation(updateMailboxPasswordSchema, { id, password }, (data, userId) =>
    changeMailboxPassword(data.id, userId, data.password),
  );
}

export async function updateMailboxProviderAction(
  id: string,
  provider: string,
): Promise<ActionResult> {
  return withAuthValidation(updateMailboxProviderSchema, { id, provider }, (data, userId) =>
    changeMailboxProvider(data.id, userId, data.provider),
  );
}

export async function updateMailboxStatusAction(
  id: string,
  status: string,
): Promise<ActionResult> {
  return withAuthValidation(updateMailboxStatusSchema, { id, status }, (data, userId) =>
    changeMailboxStatus(data.id, userId, data.status),
  );
}

export async function deleteMailboxAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeMailbox(id, userId));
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
  return withAuth((userId) => bulkChangeMailboxStatus(ids, userId, status as MailboxStatus));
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

export async function verifyMailboxConnectionAction(
  mailboxId: string,
): Promise<ActionResult<{ imap: ActionResult; smtp: ActionResult }>> {
  return withAuth(async (userId) => {
    const mailbox = await findMailboxById(mailboxId, userId);
    if (!mailbox) return { success: false, error: "Mailbox not found." };
    return verifyMailboxCredentials(
      mailbox.provider,
      mailbox.emailAddress,
      mailbox.password,
      mailbox.appPassword,
      undefined,
      mailbox.imapPassword,
    );
  });
}
