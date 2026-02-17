import type { BookingRow } from "@/types";

// ─── Row Mapper ─────────────────────────────────────────────────────────────

interface BookingWithRelations {
  readonly id: string;
  readonly subject: string;
  readonly mailbox: { readonly id: string; readonly emailAddress: string };
  readonly mailboxId: string;
  readonly attendees: readonly { readonly email: string }[];
  readonly startTime: Date;
  readonly duration: number;
  readonly timezone: string;
  readonly meetLink: string;
  readonly message: string | null;
  readonly status: string;
  readonly includeUserAsGuest: boolean;
  readonly createdAt: Date;
  readonly cancelledAt: Date | null;
}

export function toBookingRow(booking: BookingWithRelations): BookingRow {
  return {
    id: booking.id,
    subject: booking.subject,
    fromEmail: booking.mailbox.emailAddress,
    mailboxId: booking.mailboxId,
    attendeeEmails: booking.attendees.map((a) => a.email),
    startTime: booking.startTime.toISOString(),
    duration: booking.duration,
    timezone: booking.timezone,
    meetLink: booking.meetLink,
    message: booking.message,
    status: booking.status,
    includeUserAsGuest: booking.includeUserAsGuest,
    createdAt: booking.createdAt.toISOString(),
    cancelledAt: booking.cancelledAt?.toISOString() ?? null,
  };
}

// ─── Invite HTML Builder ────────────────────────────────────────────────────

interface InviteHtmlParams {
  readonly subject: string;
  readonly meetLink: string;
  readonly startTime: Date;
  readonly duration: number;
  readonly timezone: string;
  readonly message: string | null;
  readonly isCancellation?: boolean;
}

export function buildInviteHtml(params: InviteHtmlParams): string {
  const dateStr = params.startTime.toLocaleString("en-US", {
    timeZone: params.timezone,
    dateStyle: "full",
    timeStyle: "short",
  });

  const statusLabel = params.isCancellation ? "CANCELLED" : "Meeting Invitation";
  const statusColor = params.isCancellation ? "#dc2626" : "#0f172a";

  return `
    <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
      <h2 style="color: ${statusColor};">${statusLabel}: ${params.subject}</h2>
      <table style="border-collapse: collapse; width: 100%; margin: 16px 0;">
        <tr>
          <td style="padding: 8px 12px; font-weight: bold; color: #374151;">When</td>
          <td style="padding: 8px 12px;">${dateStr} (${params.duration} min)</td>
        </tr>
        <tr>
          <td style="padding: 8px 12px; font-weight: bold; color: #374151;">Where</td>
          <td style="padding: 8px 12px;">
            <a href="${params.meetLink}" style="color: #2563eb;">${params.meetLink}</a>
          </td>
        </tr>
      </table>
      ${params.message ? `<p style="margin: 16px 0; color: #374151;">${params.message.replace(/\n/g, "<br>")}</p>` : ""}
      ${
        !params.isCancellation
          ? `<a href="${params.meetLink}"
               style="display: inline-block; padding: 12px 24px; background-color: #0f172a; color: #ffffff; text-decoration: none; border-radius: 6px; margin: 16px 0;">
              Join Meeting
            </a>`
          : ""
      }
      <p style="color: #9ca3af; font-size: 12px; margin-top: 24px;">
        Sent via coldBirds
      </p>
    </div>
  `;
}

// ─── Mailbox SMTP Credentials ───────────────────────────────────────────────

interface MailboxWithCredentials {
  readonly emailAddress: string;
  readonly provider: string;
  readonly password: string | null;
  readonly appPassword: string | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly smtpPassword: string | null;
}

export function extractSmtpCredentials(mailbox: MailboxWithCredentials) {
  return {
    emailAddress: mailbox.emailAddress,
    provider: mailbox.provider,
    password: mailbox.password,
    appPassword: mailbox.appPassword,
    smtpHost: mailbox.smtpHost,
    smtpPort: mailbox.smtpPort,
    smtpUsername: mailbox.smtpUsername,
    smtpPassword: mailbox.smtpPassword,
  };
}
