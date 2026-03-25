// ─── Reply Feature Types ────────────────────────────────────────────────────

/** IMAP connection config resolved from a Mailbox record. */
export interface MailboxConnectionConfig {
  readonly host: string;
  readonly port: number;
  readonly user: string;
  readonly pass: string;
  readonly secure: boolean;
  /** OAuth 2.0 access token (M365 only). When set, used instead of `pass`. */
  readonly accessToken?: string;
}

/** IMAP folder metadata. */
export interface EmailFolder {
  readonly name: string;
  readonly path: string;
  readonly specialUse?: string;
  readonly messageCount: number;
  readonly unseenCount: number;
}

/** Lightweight email header for list views. */
export interface EmailHeader {
  readonly uid: number;
  readonly messageId: string;
  readonly subject: string;
  readonly from: EmailAddress;
  readonly to: readonly EmailAddress[];
  readonly date: string;
  readonly flags: readonly string[];
  readonly snippet: string;
  readonly inReplyTo?: string;
  readonly references?: string;
  readonly isRead: boolean;
  readonly isWarmup: boolean;
}

/** Configuration for the warmup email classifier. */
export interface WarmupFilterConfig {
  readonly userDomains: readonly string[];
}

/** An email address with optional display name. */
export interface EmailAddress {
  readonly name: string;
  readonly address: string;
}

/** Attachment metadata. */
export interface EmailAttachment {
  readonly filename: string;
  readonly contentType: string;
  readonly size: number;
  readonly partId: string;
}

/** Full email message (header + body + attachments). */
export interface EmailMessage extends EmailHeader {
  readonly htmlBody: string;
  readonly textBody: string;
  readonly cc: readonly EmailAddress[];
  readonly bcc: readonly EmailAddress[];
  readonly attachments: readonly EmailAttachment[];
}

/** A thread is a group of related messages. */
export interface EmailThread {
  readonly threadId: string;
  readonly messages: readonly EmailHeader[];
  readonly subject: string;
  readonly lastDate: string;
  readonly participantCount: number;
  readonly messageCount: number;
  readonly isRead: boolean;
}

/** Paginated email list result. */
export interface PaginatedEmails {
  readonly emails: readonly EmailHeader[];
  readonly total: number;
  readonly filteredTotal?: number;
  readonly page: number;
  readonly pageSize: number;
  readonly totalPages: number;
}

/** Mailbox option for the selector dialog. */
export interface ReplyMailboxOption {
  readonly id: string;
  readonly emailAddress: string;
  readonly provider: string;
}
