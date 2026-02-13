import type { ActionResult } from "@/types";
import type { MailboxProvider, MailboxStatus } from "@/prisma/enums";
import {
  findAllMailboxes,
  findMailboxById,
  findMailboxByEmail,
  createMailbox,
  updateMailboxStatus,
  deleteMailbox,
  bulkUpdateMailboxStatus,
} from "@/repositories/mailbox.repository";
import { findDomainById } from "@/repositories/domain.repository";
import { findVirtualProfileById } from "@/repositories/virtual-profile.repository";
import { autoConnectMailbox } from "@/services/sequencer.service";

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
  password: string;
  provider: MailboxProvider;
  domainId: string;
  virtualProfileId: string;
  isAdmin?: boolean;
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

  const smtpData = data.provider === "SMTP"
    ? {
        smtpHost: "smtp.coldbirds.com",
        smtpPort: 587,
        smtpUsername: data.emailAddress,
        smtpPassword: data.password,
      }
    : {};

  const mailbox = await createMailbox({ ...data, ...smtpData });

  // Auto-connect to all applicable sequencers (global + customer-level)
  const customerId = domain.customerId;
  await autoConnectMailbox(mailbox.id, customerId);

  return { success: true };
}

export async function changeMailboxStatus(
  id: string,
  status: MailboxStatus,
): Promise<ActionResult> {
  const existing = await findMailboxById(id);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  await updateMailboxStatus(id, status);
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
  status: MailboxStatus,
): Promise<ActionResult> {
  if (ids.length === 0) {
    return { success: false, error: "No mailboxes selected." };
  }
  await bulkUpdateMailboxStatus(ids, status);
  return { success: true };
}
