import type { ActionResult } from "@/types";
import type { MailboxProvider, MailboxStatus } from "@/prisma/enums";
import {
  findAllMailboxes,
  findMailboxById,
  findMailboxByEmail,
  createMailbox,
  purgeDeletedMailboxByEmail,
  updateMailboxStatus,
  updateMailboxPassword,
  updateMailboxProvider,
  deleteMailbox,
  bulkUpdateMailboxStatus,
  findFirstMailboxProviderByDomain,
} from "@/repositories/mailbox.repository";
import { findDomainById } from "@/repositories/domain.repository";
import { findVirtualProfileById } from "@/repositories/virtual-profile.repository";
import { autoConnectMailbox } from "@/services/sequencer.service";
import { PROVIDER_MAIL_CONFIG, getMailPassword } from "@/lib/mail-server-config";
import { toArmSafeLocalPart } from "@/lib/utils";

export async function listMailboxes(userId: string): Promise<
  ActionResult<Awaited<ReturnType<typeof findAllMailboxes>>>
> {
  const mailboxes = await findAllMailboxes(userId);
  return { success: true, data: mailboxes };
}

export async function getMailbox(
  id: string,
  userId: string,
): Promise<ActionResult<Awaited<ReturnType<typeof findMailboxById>>>> {
  const mailbox = await findMailboxById(id, userId);
  if (!mailbox) {
    return { success: false, error: "Mailbox not found." };
  }
  return { success: true, data: mailbox };
}

export async function addMailbox(
  userId: string,
  data: {
    emailAddress: string;
    password: string;
    provider: MailboxProvider;
    domainId: string;
    virtualProfileId: string;
    isAdmin?: boolean;
  },
): Promise<ActionResult> {
  const domain = await findDomainById(data.domainId, userId);
  if (!domain) {
    return { success: false, error: "Domain not found." };
  }

  const profile = await findVirtualProfileById(data.virtualProfileId, userId);
  if (!profile) {
    return { success: false, error: "Virtual profile not found." };
  }

  const domainProvider = await findFirstMailboxProviderByDomain(data.domainId);
  if (domainProvider && domainProvider.provider !== data.provider) {
    return {
      success: false,
      error: "Validation failed.",
      fieldErrors: {
        provider: [
          `This domain already uses ${domainProvider.provider}. All mailboxes on the same domain must use the same provider.`,
        ],
      },
    };
  }

  // COLD_INFRA mailboxes are provisioned on Azure ACS; ARM resource names only
  // allow [a-zA-Z0-9-]. Reject unsafe usernames at the service boundary so a
  // direct action call cannot bypass the form validation.
  if (data.provider === "COLD_INFRA") {
    const safeLocal = toArmSafeLocalPart(data.emailAddress);
    const local = data.emailAddress.split("@")[0] ?? "";
    if (safeLocal !== local) {
      return {
        success: false,
        error: "Validation failed.",
        fieldErrors: {
          emailAddress: [
            "COLD_INFRA email usernames may only contain letters, numbers, and hyphens (Azure ARM requirement).",
          ],
        },
      };
    }
  }

  const existing = await findMailboxByEmail(data.emailAddress);
  if (existing && !existing.deletedAt) {
    return {
      success: false,
      error: "Validation failed.",
      fieldErrors: { emailAddress: ["This email address is already in use."] },
    };
  }
  // Soft-deleted record occupies the unique slot — purge it so creation succeeds
  if (existing?.deletedAt) {
    await purgeDeletedMailboxByEmail(data.emailAddress);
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
  await autoConnectMailbox(mailbox.id, customerId, userId);

  return { success: true };
}

export async function changeMailboxPassword(
  id: string,
  userId: string,
  password: string,
): Promise<ActionResult> {
  const existing = await findMailboxById(id, userId);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  if (existing.status !== "PENDING") {
    return { success: false, error: "Password can only be updated for mailboxes with PENDING status." };
  }
  await updateMailboxPassword(id, password);
  return { success: true };
}

export async function changeMailboxProvider(
  id: string,
  userId: string,
  provider: MailboxProvider,
): Promise<ActionResult> {
  const existing = await findMailboxById(id, userId);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  if (existing.status !== "PENDING") {
    return { success: false, error: "Provider can only be changed for mailboxes with PENDING status." };
  }
  const config = PROVIDER_MAIL_CONFIG[provider];
  const smtpPassword = getMailPassword(provider, existing.password ?? null, (existing as { appPassword?: string | null }).appPassword ?? null);
  const serverConfig = {
    smtpHost: config.smtpHost,
    smtpPort: config.smtpPort,
    smtpUsername: existing.emailAddress,
    smtpPassword,
    imapHost: config.imapHost,
    imapPort: config.imapPort,
    imapUsername: existing.emailAddress,
    imapPassword: smtpPassword,
  };
  await updateMailboxProvider(id, provider, serverConfig);
  return { success: true };
}

export async function changeMailboxStatus(
  id: string,
  userId: string,
  status: MailboxStatus,
): Promise<ActionResult> {
  const existing = await findMailboxById(id, userId);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  await updateMailboxStatus(id, status);
  return { success: true };
}

export async function removeMailbox(id: string, userId: string): Promise<ActionResult> {
  const existing = await findMailboxById(id, userId);
  if (!existing) {
    return { success: false, error: "Mailbox not found." };
  }
  await deleteMailbox(id);
  return { success: true };
}

export async function bulkChangeMailboxStatus(
  ids: string[],
  userId: string,
  status: MailboxStatus,
): Promise<ActionResult> {
  if (ids.length === 0) {
    return { success: false, error: "No mailboxes selected." };
  }
  // Note: bulkUpdateMailboxStatus operates on IDs. The action layer should
  // already have verified these IDs belong to the user via prior checks.
  await bulkUpdateMailboxStatus(ids, status);
  return { success: true };
}
