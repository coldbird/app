/**
 * Booking Form Helpers Tests — pure utility functions + hook
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";
import { getTimezoneList, removeAllSpecialCharacters, useBookingForm } from "./use-booking-form";

describe("getTimezoneList", () => {
  it("should return an array of timezone strings", () => {
    const list = getTimezoneList();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(5);
  });

  it("should include common timezones", () => {
    const list = getTimezoneList();
    expect(list).toContain("America/New_York");
    expect(list).toContain("Europe/London");
    expect(list).toContain("Asia/Kolkata");
    expect(list).toContain("Asia/Tokyo");
  });

  it("should include user timezone at start if not already present", () => {
    const list = getTimezoneList();
    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(list).toContain(userTz);
  });

  it("should not have duplicate entries", () => {
    const list = getTimezoneList();
    const unique = new Set(list);
    expect(unique.size).toBe(list.length);
  });
});

describe("removeAllSpecialCharacters", () => {
  it("should remove spaces", () => {
    expect(removeAllSpecialCharacters("hello world")).toBe("helloworld");
  });

  it("should remove special characters", () => {
    expect(removeAllSpecialCharacters("hello@world!")).toBe("helloworld");
  });

  it("should lowercase the result", () => {
    expect(removeAllSpecialCharacters("HelloWorld")).toBe("helloworld");
  });

  it("should keep digits", () => {
    expect(removeAllSpecialCharacters("test123")).toBe("test123");
  });

  it("should handle empty string", () => {
    expect(removeAllSpecialCharacters("")).toBe("");
  });

  it("should remove hyphens and underscores", () => {
    expect(removeAllSpecialCharacters("hello-world_test")).toBe("helloworldtest");
  });

  it("should handle all special characters", () => {
    expect(removeAllSpecialCharacters("!@#$%^&*()")).toBe("");
  });
});

// ─── useBookingForm hook ────────────────────────────────────────────────────

describe("useBookingForm", () => {
  const mockMailboxOptions = [
    { id: "mb1", emailAddress: "test@example.com" },
    { id: "mb2", emailAddress: "other@company.com" },
  ];

  it("initializes with default values when no initialData", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    expect(result.current.isEdit).toBe(false);
    expect(result.current.mailboxId).toBe("");
    expect(result.current.toEmails).toEqual([]);
    expect(result.current.includeUserAsGuest).toBe(true);
  });

  it("initializes with initialData values (isEdit = true)", () => {
    const initialData = {
      id: "b1",
      subject: "Existing Meeting",
      fromEmail: "test@example.com",
      mailboxId: "mb1",
      attendeeEmails: ["attendee@example.com"],
      startTime: "2026-03-01T10:00:00.000Z",
      duration: 45,
      timezone: "America/New_York",
      meetLink: "https://meet.example.com",
      message: "Custom message",
      status: "SCHEDULED" as const,
      includeUserAsGuest: false,
      createdAt: "2026-02-20T00:00:00.000Z",
      cancelledAt: null,
    };
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions, initialData }),
    );

    expect(result.current.isEdit).toBe(true);
    expect(result.current.mailboxId).toBe("mb1");
    expect(result.current.toEmails).toEqual(["attendee@example.com"]);
    expect(result.current.subject).toBe("Existing Meeting");
    expect(result.current.duration).toBe("45");
    expect(result.current.meetLink).toBe("https://meet.example.com");
    expect(result.current.message).toBe("Custom message");
    expect(result.current.includeUserAsGuest).toBe(false);
  });

  it("returns empty string from getStartTimeISO when date is not set", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    act(() => {
      result.current.setSelectedDate(undefined);
    });
    expect(result.current.getStartTimeISO()).toBe("");
  });

  it("auto-generates subject when mailbox is selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    act(() => {
      result.current.setMailboxId("mb1");
    });
    // Subject should be auto-generated with mailbox info
    expect(result.current.subject).toContain("Invitation from");
    expect(result.current.subject).toContain("Example");
  });

  it("auto-generates Jitsi meet link when mailbox is selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    act(() => {
      result.current.setMailboxId("mb1");
    });
    expect(result.current.meetLink).toContain("meet.jit.si/meeting-");
  });

  it("clears subject when no mailbox/date/hour are available", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    // No mailbox selected, subject should be empty
    expect(result.current.subject).toBe("");
  });

  it("clears meet link when no mailbox is selected and meetLinkManuallyEdited is false", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    // No mailbox selected, meetLink should be empty
    expect(result.current.meetLink).toBe("");
  });

  it("does not auto-generate subject when manually edited", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    act(() => {
      result.current.setSubjectManuallyEdited(true);
      result.current.setSubject("Custom Subject");
      result.current.setMailboxId("mb1");
    });
    expect(result.current.subject).toBe("Custom Subject");
  });

  it("builds valid ISO string from getStartTimeISO", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions: mockMailboxOptions }),
    );
    act(() => {
      result.current.setSelectedDate(new Date("2026-03-01"));
      result.current.setHour("10");
      result.current.setMinute("30");
    });
    const iso = result.current.getStartTimeISO();
    expect(iso).toBeTruthy();
    expect(new Date(iso).toISOString()).toBe(iso);
  });
});
