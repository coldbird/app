/**
 * ICS (iCalendar) file generator for booking invites.
 * Follows RFC 5545 for single-event calendar invitations.
 */

// ─── Types ──────────────────────────────────────────────────────────────────

type ICSMethod = "REQUEST" | "CANCEL";

interface ICSEventParams {
  readonly uid: string;
  readonly sequence: number;
  readonly method: ICSMethod;
  readonly summary: string;
  readonly description: string;
  readonly startTime: Date;
  readonly durationMinutes: number;
  readonly timezone: string;
  readonly location: string;
  readonly organizerEmail: string;
  readonly organizerName: string;
  readonly attendeeEmails: readonly string[];
}

// ─── Helpers ────────────────────────────────────────────────────────────────

/** Format Date to ICS UTC timestamp: 20260217T143000Z */
function formatDateUTC(date: Date): string {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Fold long lines per RFC 5545 (max 75 octets per line) */
function foldLine(line: string): string {
  const MAX = 75;
  if (line.length <= MAX) return line;

  const parts: string[] = [];
  parts.push(line.substring(0, MAX));
  let remaining = line.substring(MAX);

  while (remaining.length > 0) {
    const chunk = remaining.substring(0, MAX - 1);
    parts.push(` ${chunk}`);
    remaining = remaining.substring(MAX - 1);
  }

  return parts.join("\r\n");
}

// ─── Generator ──────────────────────────────────────────────────────────────

export function generateICS(params: ICSEventParams): string {
  const {
    uid,
    sequence,
    method,
    summary,
    description,
    startTime,
    durationMinutes,
    location,
    organizerEmail,
    organizerName,
    attendeeEmails,
  } = params;

  const endTime = new Date(startTime.getTime() + durationMinutes * 60 * 1000);
  const now = new Date();
  const status = method === "CANCEL" ? "CANCELLED" : "CONFIRMED";

  const attendeeLines = attendeeEmails
    .map(
      (email) =>
        foldLine(
          `ATTENDEE;CUTYPE=INDIVIDUAL;ROLE=REQ-PARTICIPANT;PARTSTAT=NEEDS-ACTION;RSVP=TRUE:mailto:${email}`,
        ),
    )
    .join("\r\n");

  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//coldBirds//Booking//EN",
    `METHOD:${method}`,
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    foldLine(`UID:${uid}`),
    `SEQUENCE:${sequence}`,
    `DTSTAMP:${formatDateUTC(now)}`,
    `DTSTART:${formatDateUTC(startTime)}`,
    `DTEND:${formatDateUTC(endTime)}`,
    foldLine(`SUMMARY:${escapeICSText(summary)}`),
    foldLine(`DESCRIPTION:${escapeICSText(description)}`),
    foldLine(`LOCATION:${escapeICSText(location)}`),
    `STATUS:${status}`,
    foldLine(
      `ORGANIZER;CN=${escapeICSText(organizerName)}:mailto:${organizerEmail}`,
    ),
    attendeeLines,
    "TRANSP:OPAQUE",
    "END:VEVENT",
    "END:VCALENDAR",
  ];

  return lines.filter(Boolean).join("\r\n") + "\r\n";
}

/** Escape special characters in ICS text fields */
function escapeICSText(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\n/g, "\\n");
}
