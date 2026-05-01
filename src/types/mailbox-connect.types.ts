// SQS message payload sent from dispatch → consumer Lambda
//
// Discriminated union: `kind` differentiates plain SMTP/IMAP credentials
// from Microsoft 365 OAuth 2.0 (XOAUTH2) credentials. Older messages in
// flight (queued before this change) lack `kind` entirely — the consumer
// MUST treat absence as "plain" for backward compatibility.

export interface PlainAuthConnectCheckMessage {
  readonly kind: "plain";
  readonly mailboxId: string;
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly smtpUsername: string;
  readonly smtpPassword: string;
  readonly imapHost: string;
  readonly imapPort: number;
  readonly imapUsername: string;
  readonly imapPassword: string;
}

export interface OAuthConnectCheckMessage {
  readonly kind: "oauth";
  readonly mailboxId: string;
  readonly smtpHost: string;
  readonly smtpPort: number;
  readonly imapHost: string;
  readonly imapPort: number;
  readonly username: string;
  readonly accessToken: string;
}

export type MailboxConnectCheckMessage =
  | PlainAuthConnectCheckMessage
  | OAuthConnectCheckMessage;

/**
 * Parse a raw SQS body into a typed message. If `kind` is missing (older
 * messages dispatched before discriminated-union rollout), default to plain.
 */
export function parseConnectCheckMessage(body: string): MailboxConnectCheckMessage {
  const raw = JSON.parse(body) as Partial<MailboxConnectCheckMessage> &
    Record<string, unknown>;
  if (raw.kind === "oauth") return raw as OAuthConnectCheckMessage;
  return {
    kind: "plain",
    ...(raw as Omit<PlainAuthConnectCheckMessage, "kind">),
  };
}

// POST body sent from consumer Lambda → Next.js result API route
export interface MailboxConnectResultPayload {
  readonly mailboxId: string;
  readonly smtpOk: boolean;
  readonly imapOk: boolean;
  readonly errorMessage?: string;
}
