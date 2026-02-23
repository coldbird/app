import { describe, it, expect } from "@jest/globals";
import {
  toBookingRow,
  buildInviteHtml,
  extractSmtpCredentials,
} from "@/services/booking-helpers";

// ─── toBookingRow ───────────────────────────────────────────────────────────

describe("toBookingRow", () => {
  const baseBooking = {
    id: "bk_1",
    subject: "Intro call",
    mailbox: { id: "mb_1", emailAddress: "alice@example.com" },
    mailboxId: "mb_1",
    attendees: [{ email: "bob@example.com" }, { email: "carol@example.com" }],
    startTime: new Date("2026-03-15T10:00:00Z"),
    duration: 30,
    timezone: "America/New_York",
    meetLink: "https://meet.google.com/abc",
    message: "Looking forward to it!",
    status: "SCHEDULED",
    includeUserAsGuest: true,
    createdAt: new Date("2026-03-10T08:00:00Z"),
    cancelledAt: null,
  } as const;

  it("converts startTime and createdAt to ISO strings", () => {
    const row = toBookingRow(baseBooking);

    expect(row.startTime).toBe("2026-03-15T10:00:00.000Z");
    expect(row.createdAt).toBe("2026-03-10T08:00:00.000Z");
  });

  it("maps attendee objects to email strings", () => {
    const row = toBookingRow(baseBooking);

    expect(row.attendeeEmails).toEqual(["bob@example.com", "carol@example.com"]);
  });

  it("extracts fromEmail from nested mailbox relation", () => {
    const row = toBookingRow(baseBooking);

    expect(row.fromEmail).toBe("alice@example.com");
  });

  it("returns null cancelledAt when booking is not cancelled", () => {
    const row = toBookingRow(baseBooking);

    expect(row.cancelledAt).toBeNull();
  });

  it("converts cancelledAt to ISO string when present", () => {
    const cancelled = {
      ...baseBooking,
      cancelledAt: new Date("2026-03-14T12:00:00Z"),
    };
    const row = toBookingRow(cancelled);

    expect(row.cancelledAt).toBe("2026-03-14T12:00:00.000Z");
  });

  it("passes through scalar fields unchanged", () => {
    const row = toBookingRow(baseBooking);

    expect(row.id).toBe("bk_1");
    expect(row.subject).toBe("Intro call");
    expect(row.mailboxId).toBe("mb_1");
    expect(row.duration).toBe(30);
    expect(row.timezone).toBe("America/New_York");
    expect(row.meetLink).toBe("https://meet.google.com/abc");
    expect(row.message).toBe("Looking forward to it!");
    expect(row.status).toBe("SCHEDULED");
    expect(row.includeUserAsGuest).toBe(true);
  });
});

// ─── buildInviteHtml ────────────────────────────────────────────────────────

describe("buildInviteHtml", () => {
  const baseParams = {
    subject: "Demo call",
    meetLink: "https://meet.google.com/xyz",
    startTime: new Date("2026-04-01T14:00:00Z"),
    duration: 45,
    timezone: "UTC",
    message: null,
  } as const;

  it("includes 'Meeting Invitation' heading for normal invite", () => {
    const html = buildInviteHtml(baseParams);

    expect(html).toContain("Meeting Invitation");
  });

  it("includes 'Join Meeting' link for normal invite", () => {
    const html = buildInviteHtml(baseParams);

    expect(html).toContain("Join Meeting");
    expect(html).toContain(`href="${baseParams.meetLink}"`);
  });

  it("includes 'CANCELLED' in red for cancellation", () => {
    const html = buildInviteHtml({ ...baseParams, isCancellation: true });

    expect(html).toContain("CANCELLED");
    expect(html).toContain("#dc2626");
  });

  it("does not include 'Join Meeting' link for cancellation", () => {
    const html = buildInviteHtml({ ...baseParams, isCancellation: true });

    expect(html).not.toContain("Join Meeting");
  });

  it("includes message when provided", () => {
    const html = buildInviteHtml({ ...baseParams, message: "See you there!" });

    expect(html).toContain("See you there!");
  });

  it("converts newlines in message to <br>", () => {
    const html = buildInviteHtml({
      ...baseParams,
      message: "Line one\nLine two\nLine three",
    });

    expect(html).toContain("Line one<br>Line two<br>Line three");
  });

  it("omits message paragraph when message is null", () => {
    const html = buildInviteHtml(baseParams);

    // The message <p> has margin: 16px 0 — table cells don't
    expect(html).not.toContain('<p style="margin: 16px 0;');
  });

  it("includes duration in output", () => {
    const html = buildInviteHtml(baseParams);

    expect(html).toContain("45 min");
  });

  it("includes subject in heading", () => {
    const html = buildInviteHtml(baseParams);

    expect(html).toContain("Demo call");
  });
});

// ─── extractSmtpCredentials ─────────────────────────────────────────────────

describe("extractSmtpCredentials", () => {
  it("passes through all fields correctly", () => {
    const mailbox = {
      emailAddress: "user@example.com",
      provider: "GOOGLE",
      password: "secret123",
      appPassword: "app-secret",
      smtpHost: "smtp.example.com",
      smtpPort: 587,
      smtpUsername: "user@example.com",
      smtpPassword: "smtp-secret",
    } as const;

    const creds = extractSmtpCredentials(mailbox);

    expect(creds).toEqual({
      emailAddress: "user@example.com",
      provider: "GOOGLE",
      password: "secret123",
      appPassword: "app-secret",
      smtpHost: "smtp.example.com",
      smtpPort: 587,
      smtpUsername: "user@example.com",
      smtpPassword: "smtp-secret",
    });
  });

  it("preserves null fields as null", () => {
    const mailbox = {
      emailAddress: "user@custom.com",
      provider: "CUSTOM",
      password: null,
      appPassword: null,
      smtpHost: null,
      smtpPort: null,
      smtpUsername: null,
      smtpPassword: null,
    } as const;

    const creds = extractSmtpCredentials(mailbox);

    expect(creds.password).toBeNull();
    expect(creds.appPassword).toBeNull();
    expect(creds.smtpHost).toBeNull();
    expect(creds.smtpPort).toBeNull();
    expect(creds.smtpUsername).toBeNull();
    expect(creds.smtpPassword).toBeNull();
  });

  it("handles mixed null and non-null fields", () => {
    const mailbox = {
      emailAddress: "user@hybrid.com",
      provider: "MICROSOFT",
      password: "pass",
      appPassword: null,
      smtpHost: "smtp.hybrid.com",
      smtpPort: 465,
      smtpUsername: null,
      smtpPassword: null,
    } as const;

    const creds = extractSmtpCredentials(mailbox);

    expect(creds.emailAddress).toBe("user@hybrid.com");
    expect(creds.password).toBe("pass");
    expect(creds.appPassword).toBeNull();
    expect(creds.smtpHost).toBe("smtp.hybrid.com");
    expect(creds.smtpPort).toBe(465);
    expect(creds.smtpUsername).toBeNull();
    expect(creds.smtpPassword).toBeNull();
  });
});
