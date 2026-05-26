import { type MailboxProvider } from "@/prisma/enums";

/**
 * Provider-based mail server configuration.
 * SMTP / IMAP host+port defaults per mailbox provider.
 * No manual entry needed — these are auto-populated on confirmation.
 */

export interface MailServerConfig {
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly imapHost: string;
  readonly imapPort: number;
}

export const PROVIDER_MAIL_CONFIG: Record<string, MailServerConfig> = {
  GSUITE: {
    smtpHost: "smtp.gmail.com",
    smtpPort: 587,
    imapHost: "imap.gmail.com",
    imapPort: 993,
  },
  MICROSOFT365: {
    smtpHost: "smtp.office365.com",
    smtpPort: 587,
    imapHost: "outlook.office365.com",
    imapPort: 993,
  },
  SMTP: {
    smtpHost: "smtp.coldbirds.com",
    smtpPort: 587,
    imapHost: "imap.coldbirds.com",
    imapPort: 993,
  },
  COLD_INFRA: {
    smtpHost: "mail.coldbirds.com",
    smtpPort: 587,
    imapHost: "mail.coldbirds.com",
    imapPort: 993,
  },
} satisfies Record<MailboxProvider, MailServerConfig>;

/**
 * Get the IMAP/SMTP password for a mailbox based on its provider.
 * - GSUITE → uses App Password
 * - COLD_INFRA → uses imapPassword (Stalwart-issued); falls back to mailboxPassword
 * - MICROSOFT365 / SMTP → uses the mailbox password
 */
export function getMailPassword(
  provider: string,
  mailboxPassword: string | null,
  appPassword: string | null,
  imapPassword?: string | null,
): string | null {
  if (provider === "GSUITE") return appPassword;
  if (provider === "COLD_INFRA") return imapPassword ?? mailboxPassword;
  return mailboxPassword;
}
