/**
 * Send emails via user's own mailbox SMTP credentials.
 * Uses nodemailer with per-provider server config.
 */

import { createTransport } from "nodemailer";
import {
  PROVIDER_MAIL_CONFIG,
  getMailPassword,
} from "@/lib/mail-server-config";

// ─── Types ──────────────────────────────────────────────────────────────────

interface SmtpMailbox {
  readonly emailAddress: string;
  readonly provider: string;
  readonly password: string | null;
  readonly appPassword: string | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly smtpPassword: string | null;
}

interface SmtpSendOptions {
  readonly to: readonly string[];
  readonly subject: string;
  readonly html: string;
  readonly icsContent: string;
  readonly icsMethod: "REQUEST" | "CANCEL";
}

interface SmtpResult {
  readonly success: boolean;
  readonly error?: string;
}

// ─── SMTP Sending ───────────────────────────────────────────────────────────

export async function sendViaMailbox(
  mailbox: SmtpMailbox,
  options: SmtpSendOptions,
): Promise<SmtpResult> {
  // Resolve SMTP server config
  const smtpHost =
    mailbox.smtpHost ?? PROVIDER_MAIL_CONFIG[mailbox.provider]?.smtpHost;
  const smtpPort =
    mailbox.smtpPort ?? PROVIDER_MAIL_CONFIG[mailbox.provider]?.smtpPort;

  if (!smtpHost || !smtpPort) {
    return { success: false, error: "SMTP configuration not found for this mailbox." };
  }

  // Resolve password based on provider
  const password = mailbox.smtpPassword
    ?? getMailPassword(mailbox.provider, mailbox.password, mailbox.appPassword);

  if (!password) {
    const hint =
      mailbox.provider === "GSUITE"
        ? "App Password is required for Google Workspace mailboxes."
        : "Mailbox password is missing.";
    return { success: false, error: hint };
  }

  const authUser = mailbox.smtpUsername ?? mailbox.emailAddress;

  const transporter = createTransport({
    host: smtpHost,
    port: smtpPort,
    secure: false, // STARTTLS on 587
    auth: { user: authUser, pass: password },
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 15_000,
  });

  try {
    await transporter.sendMail({
      from: mailbox.emailAddress,
      to: options.to.join(", "),
      subject: options.subject,
      html: options.html,
      icalEvent: {
        method: options.icsMethod,
        content: options.icsContent,
      },
    });
    transporter.close();
    return { success: true };
  } catch (err: unknown) {
    transporter.close();
    const message =
      err instanceof Error ? err.message : "Failed to send email via mailbox.";
    return { success: false, error: `SMTP send failed: ${message}` };
  }
}
