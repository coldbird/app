import { ImapFlow } from "imapflow";
import { createTransport } from "nodemailer";
import type { ActionResult } from "@/types";
import {
  PROVIDER_MAIL_CONFIG,
  getMailPassword,
} from "@/lib/mail-server-config";

// ─── Result type for combined verification ──────────────────────────────────

export interface ConnectionTestResult {
  readonly imap: ActionResult;
  readonly smtp: ActionResult;
}

/**
 * Verify IMAP credentials by connecting and authenticating.
 * Returns success/failure with a descriptive error message.
 */
export async function verifyImapCredentials(
  host: string,
  port: number,
  user: string,
  pass: string,
): Promise<ActionResult> {
  const client = new ImapFlow({
    host,
    port,
    secure: port === 993,
    auth: { user, pass },
    logger: false,
    // Aggressive timeouts so the UI doesn't hang
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  } as ConstructorParameters<typeof ImapFlow>[0]);

  // Prevent unhandled 'error' events from crashing the process.
  // ImapFlow can emit errors after connect() rejects (e.g. socket timeout
  // after an auth failure). We capture the first error and swallow the rest.
  let capturedError: Error | null = null;
  client.on("error", (err: Error) => {
    if (!capturedError) capturedError = err;
  });

  try {
    await client.connect();
    await client.logout();
    return { success: true };
  } catch (err: unknown) {
    const source = capturedError ?? err;
    // ImapFlow wraps the real server response in `responseText` or `responseStatus`.
    // e.g. "Command failed" is generic; "Invalid credentials (Failure)" is the real reason.
    const responseText =
      source && typeof source === "object" && "responseText" in source
        ? String((source as Record<string, unknown>).responseText)
        : null;
    const baseMessage =
      source instanceof Error ? source.message : "Unknown error";
    const detail = responseText && responseText !== baseMessage
      ? `${baseMessage} — ${responseText}`
      : baseMessage;
    return { success: false, error: `IMAP failed: ${detail}` };
  }
}

/**
 * Verify SMTP credentials by connecting, doing STARTTLS, and authenticating.
 * Uses nodemailer's verify() which does EHLO + AUTH without sending mail.
 */
export async function verifySmtpCredentials(
  host: string,
  port: number,
  user: string,
  pass: string,
): Promise<ActionResult> {
  const transporter = createTransport({
    host,
    port,
    secure: false, // STARTTLS on 587
    auth: { user, pass },
    connectionTimeout: 10_000,
    greetingTimeout: 10_000,
    socketTimeout: 10_000,
  });

  try {
    await transporter.verify();
    transporter.close();
    return { success: true };
  } catch (err: unknown) {
    transporter.close();
    const message =
      err instanceof Error ? err.message : "Unknown SMTP verification error.";
    return { success: false, error: `SMTP failed: ${message}` };
  }
}

/**
 * High-level: verify a mailbox's credentials against both IMAP and SMTP.
 * Resolves server details + password automatically.
 * Runs both checks in parallel for speed.
 */
export async function verifyMailboxCredentials(
  provider: string,
  emailAddress: string,
  mailboxPassword: string | null,
  appPassword: string | null,
): Promise<ActionResult<ConnectionTestResult>> {
  const config = PROVIDER_MAIL_CONFIG[provider];
  if (!config) {
    return { success: false, error: `Unknown provider: ${provider}` };
  }

  const password = getMailPassword(provider, mailboxPassword, appPassword);
  if (!password) {
    return {
      success: false,
      error:
        provider === "GSUITE"
          ? "App Password is required for Google Workspace mailboxes."
          : "Mailbox password is missing.",
    };
  }

  const email = emailAddress.toLowerCase();

  const [imap, smtp] = await Promise.all([
    verifyImapCredentials(config.imapHost, config.imapPort, email, password),
    verifySmtpCredentials(config.smtpHost, config.smtpPort, email, password),
  ]);

  return {
    success: imap.success && smtp.success,
    data: { imap, smtp },
    error: !imap.success || !smtp.success
      ? [imap.error, smtp.error].filter(Boolean).join(" | ")
      : undefined,
  };
}
