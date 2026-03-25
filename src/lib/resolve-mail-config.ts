/**
 * Resolve IMAP/SMTP connection config from a Mailbox database record.
 * Supports per-mailbox overrides and provider defaults.
 */

import {
  PROVIDER_MAIL_CONFIG,
  getMailPassword,
} from "@/lib/mail-server-config";
import type { MailboxConnectionConfig } from "@/types/reply.types";

interface MailboxRecord {
  readonly emailAddress: string;
  readonly provider: string;
  readonly password: string | null;
  readonly appPassword: string | null;
  readonly imapHost: string | null;
  readonly imapPort: number | null;
  readonly imapUsername: string | null;
  readonly imapPassword: string | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly smtpPassword: string | null;
  /** M365 OAuth 2.0 access token. When present, used instead of basic-auth password. */
  readonly oauthAccessToken?: string | null;
}

/**
 * Resolve IMAP connection config from a mailbox record.
 * Priority: per-mailbox overrides → provider defaults.
 */
export function resolveImapConfig(
  mailbox: MailboxRecord,
): MailboxConnectionConfig | null {
  const providerConfig = PROVIDER_MAIL_CONFIG[mailbox.provider];

  const host = mailbox.imapHost ?? providerConfig?.imapHost;
  const port = mailbox.imapPort ?? providerConfig?.imapPort;

  if (!host || !port) return null;

  const user = mailbox.imapUsername ?? mailbox.emailAddress;

  // M365 OAuth: bypass password — caller must provide a fresh access token
  if (mailbox.provider === "MICROSOFT365" && mailbox.oauthAccessToken) {
    return { host, port, user, pass: "", secure: port === 993, accessToken: mailbox.oauthAccessToken };
  }

  const pass =
    mailbox.imapPassword ??
    getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);

  if (!pass) return null;

  return { host, port, user, pass, secure: port === 993 };
}

/**
 * Resolve SMTP connection config from a mailbox record.
 * Priority: per-mailbox overrides → provider defaults.
 */
export function resolveSmtpConfig(
  mailbox: MailboxRecord,
): MailboxConnectionConfig | null {
  const providerConfig = PROVIDER_MAIL_CONFIG[mailbox.provider];

  const host = mailbox.smtpHost ?? providerConfig?.smtpHost;
  const port = mailbox.smtpPort ?? providerConfig?.smtpPort;

  if (!host || !port) return null;

  const user = mailbox.smtpUsername ?? mailbox.emailAddress;

  // M365 OAuth: bypass password — caller must provide a fresh access token
  if (mailbox.provider === "MICROSOFT365" && mailbox.oauthAccessToken) {
    return { host, port, user, pass: "", secure: false, accessToken: mailbox.oauthAccessToken };
  }

  const pass =
    mailbox.smtpPassword ??
    getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);

  if (!pass) return null;

  return { host, port, user, pass, secure: false };
}
