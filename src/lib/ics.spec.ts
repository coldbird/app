/**
 * ICS Generator Tests — RFC 5545 calendar invite generation
 */

import { describe, it, expect } from "@jest/globals";
import { generateICS } from "./ics";

const baseParams = {
  uid: "test-uid-123",
  sequence: 0,
  method: "REQUEST" as const,
  summary: "Test Meeting",
  description: "A test meeting description",
  startTime: new Date("2026-03-15T14:00:00Z"),
  durationMinutes: 30,
  timezone: "America/New_York",
  location: "Zoom",
  organizerEmail: "org@example.com",
  organizerName: "Test Organizer",
  attendeeEmails: ["a@example.com", "b@example.com"],
};

describe("generateICS", () => {
  it("should produce valid ICS with VCALENDAR wrapper", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("BEGIN:VCALENDAR");
    expect(ics).toContain("END:VCALENDAR");
    expect(ics).toContain("VERSION:2.0");
    expect(ics).toContain("PRODID:-//coldBirds//Booking//EN");
  });

  it("should contain VEVENT block", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).toContain("END:VEVENT");
  });

  it("should set METHOD from params", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("METHOD:REQUEST");
  });

  it("should use CANCEL method with CANCELLED status", () => {
    const ics = generateICS({ ...baseParams, method: "CANCEL" });
    expect(ics).toContain("METHOD:CANCEL");
    expect(ics).toContain("STATUS:CANCELLED");
  });

  it("should use CONFIRMED status for REQUEST method", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("STATUS:CONFIRMED");
  });

  it("should include UID and SEQUENCE", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("UID:test-uid-123");
    expect(ics).toContain("SEQUENCE:0");
  });

  it("should format DTSTART and DTEND in UTC format", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("DTSTART:20260315T140000Z");
    // 14:00 + 30 min = 14:30
    expect(ics).toContain("DTEND:20260315T143000Z");
  });

  it("should include summary, description, and location", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("SUMMARY:Test Meeting");
    expect(ics).toContain("DESCRIPTION:A test meeting description");
    expect(ics).toContain("LOCATION:Zoom");
  });

  it("should include organizer with CN and mailto", () => {
    const ics = generateICS(baseParams);
    expect(ics).toContain("ORGANIZER;CN=Test Organizer:mailto:org@example.com");
  });

  it("should include attendees with RSVP", () => {
    const ics = generateICS(baseParams);
    // Folded lines join with CRLF + space, so unfold to check content
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("mailto:a@example.com");
    expect(unfolded).toContain("mailto:b@example.com");
    expect(unfolded).toContain("RSVP=TRUE");
  });

  it("should escape special characters in text fields", () => {
    const ics = generateICS({
      ...baseParams,
      summary: "Meeting; with, special\\chars\nand newlines",
    });
    expect(ics).toContain("SUMMARY:Meeting\\; with\\, special\\\\chars\\nand newlines");
  });

  it("should end with CRLF", () => {
    const ics = generateICS(baseParams);
    expect(ics.endsWith("\r\n")).toBe(true);
  });

  it("should handle empty attendee list", () => {
    const ics = generateICS({ ...baseParams, attendeeEmails: [] });
    expect(ics).toContain("BEGIN:VEVENT");
    expect(ics).not.toContain("ATTENDEE");
  });

  it("should calculate correct end time for longer meetings", () => {
    const ics = generateICS({ ...baseParams, durationMinutes: 120 });
    // 14:00 + 120 min = 16:00
    expect(ics).toContain("DTEND:20260315T160000Z");
  });

  it("should fold long lines", () => {
    const longEmail = `very-long-email-address-that-exceeds-normal-limits@extremelylongdomainname.example.com`;
    const ics = generateICS({
      ...baseParams,
      attendeeEmails: [longEmail],
    });
    // Long lines get folded with CRLF + space; unfold to verify content
    const unfolded = ics.replace(/\r\n /g, "");
    expect(unfolded).toContain("ATTENDEE");
    expect(unfolded).toContain(longEmail);
  });
});
