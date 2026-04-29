// SQS message payload sent from dispatch → consumer Lambda
export interface MailboxConnectCheckMessage {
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

// POST body sent from consumer Lambda → Next.js result API route
export interface MailboxConnectResultPayload {
  readonly mailboxId: string;
  readonly smtpOk: boolean;
  readonly imapOk: boolean;
  readonly errorMessage?: string;
}
