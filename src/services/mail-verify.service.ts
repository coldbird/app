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

  try {
    await client.connect();
    await client.logout();
    return { success: true };
  } catch (err: unknown) {
    const message =
      err instanceof Error ? err.message : "Unknown IMAP verification error.";
    return { success: false, error: `IMAP verification failed: ${message}` };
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
