import type { ActionResult } from "@/types";
import {
  findAllMailboxes,
  findMailboxById,
  findMailboxByEmail,
  createMailbox,
  updateMailboxStatus,
  updateMailboxInstantly,
  deleteMailbox,
  bulkUpdateMailboxStatus,
} from "@/repositories/mailbox.repository";
import { findDomainById } from "@/repositories/domain.repository";
import { findVirtualProfileById } from "@/repositories/virtual-profile.repository";

export async function listMailboxes(): Promise<
  ActionResult<Awaited<ReturnType<typeof findAllMailboxes>>>
> {
  const mailboxes = await findAllMailboxes();
  return { success: true, data: mailboxes };
}

export async function getMailbox(
  id: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findMailboxById>>>> {
  const mailbox = await findMailboxById(id);
  if (!mailbox) {
    return { success: false, error: "Mailbox not found." };
  }
  return { success: true, data: mailbox };
}

export async function addMailbox(data: {
  emailAddress: string;
  provider: string;
  domainId: string;
  virtualProfileId: string;
  smtpHost?: string;
  smtpPort?: number;
  smtpUsername?: string;
  smtpPassword?: string;
}): Promise<ActionResult> {
  const domain = await findDomainById(data.domainId);
  if (!domain) {
    return { success: false, error: "Domain not found." };
  }

  const profile = await findVirtualProfileById(data.virtualProfileId);
  if (!profile) {
    return { success: false, error: "Virtual profile not found." };
  }

  const existing = await findMailboxByEmail(data.emailAddress);
  if (existing) {
    return {
      success: false,
      error: "Validation failed.",
      fieldErrors: { emailAddress: ["This email address is already in use."] },
    };
  }

  await createMailbox(data);
  return { success: true };
}

export async function changeMailboxStatus(
  id: string,
  status: string,
): Promise<ActionResult> {
  const existing = await findMailboxById(id);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  await updateMailboxStatus(id, status);
  return { success: true };
}

export async function toggleMailboxInstantly(
  id: string,
  instantlyLinked: boolean,
): Promise<ActionResult> {
  const existing = await findMailboxById(id);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  await updateMailboxInstantly(id, instantlyLinked);
  return { success: true };
}

export async function removeMailbox(id: string): Promise<ActionResult> {
  const existing = await findMailboxById(id);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  await deleteMailbox(id);
  return { success: true };
}

export async function bulkChangeMailboxStatus(
  ids: string[],
  status: string,
): Promise<ActionResult> {
  if (ids.length === 0) {
    return { success: false, error: "No mailboxes selected." };
  }
  await bulkUpdateMailboxStatus(ids, status);
  return { success: true };
}
