import { ImapFlow } from "imapflow";
import type { ActionResult } from "@/types";
import {
  PROVIDER_MAIL_CONFIG,
  getMailPassword,
} from "@/lib/mail-server-config";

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
    return { success: false, error: `IMAP verification failed: ${detail}` };
  }
}

/**
 * High-level: verify a mailbox's credentials based on its provider.
 * Resolves server details + password automatically.
 */
export async function verifyMailboxCredentials(
  provider: string,
  emailAddress: string,
  mailboxPassword: string | null,
  appPassword: string | null,
): Promise<ActionResult> {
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

  return verifyImapCredentials(
    config.imapHost,
    config.imapPort,
    emailAddress,
    password,
  );
}
