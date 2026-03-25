/**
 * Reply/compose email service — sends emails via SMTP and optionally
 * appends the sent message to the IMAP Sent folder.
 */

import { createTransport } from "nodemailer";
import type { MailboxConnectionConfig } from "@/types/reply.types";

// ─── Types ──────────────────────────────────────────────────────────────────

interface EmailAttachmentPayload {
  readonly filename: string;
  readonly contentType: string;
  readonly content: string; // base64
}

interface SendEmailOptions {
  readonly from: string;
  readonly to: string;
  readonly cc?: string;
  readonly subject: string;
  readonly htmlBody: string;
  readonly inReplyTo?: string;
  readonly references?: string;
  readonly attachments?: readonly EmailAttachmentPayload[];
}

interface SendResult {
  readonly success: boolean;
  readonly error?: string;
}

// ─── SMTP Sending ───────────────────────────────────────────────────────────

export async function sendReplyEmail(
  smtpConfig: MailboxConnectionConfig,
  options: SendEmailOptions,
): Promise<SendResult> {
  const auth = smtpConfig.accessToken
    ? { type: "OAuth2" as const, user: smtpConfig.user, accessToken: smtpConfig.accessToken }
    : { user: smtpConfig.user, pass: smtpConfig.pass };

  const transporter = createTransport({
    host: smtpConfig.host,
    port: smtpConfig.port,
    secure: smtpConfig.secure,
    auth,
    connectionTimeout: 15_000,
    greetingTimeout: 15_000,
    socketTimeout: 15_000,
  });

  try {
    await transporter.sendMail({
      from: options.from,
      to: options.to,
      ...(options.cc ? { cc: options.cc } : {}),
      subject: options.subject,
      html: options.htmlBody,
      ...(options.inReplyTo
        ? {
            inReplyTo: options.inReplyTo,
            references: options.references ?? options.inReplyTo,
          }
        : {}),
      ...(options.attachments && options.attachments.length > 0
        ? {
            attachments: options.attachments.map((att) => ({
              filename: att.filename,
              content: Buffer.from(att.content, "base64"),
              contentType: att.contentType,
            })),
          }
        : {}),
    });
    transporter.close();
    return { success: true };
  } catch (err: unknown) {
    transporter.close();
    const message =
      err instanceof Error ? err.message : "Failed to send email.";
    return { success: false, error: `SMTP send failed: ${message}` };
  }
}
