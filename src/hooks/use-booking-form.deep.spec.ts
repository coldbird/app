/**
 * Booking Form Hook Deep Tests — Additional coverage for useBookingForm hook.
 *
 * The existing spec covers getTimezoneList and removeAllSpecialCharacters utilities.
 * This file tests the hook itself via renderHook: state initialization, auto-generation
 * of subject/meetLink, edit mode, and getStartTimeISO.
 */

import { describe, it, expect } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";
import { useBookingForm } from "./use-booking-form";
import type { MailboxOption, BookingRow } from "@/types";

const mailboxOptions: MailboxOption[] = [
  { id: "mb_1", emailAddress: "john.doe@acme.com" },
  { id: "mb_2", emailAddress: "jane.smith@corp.io" },
];

const initialBooking: BookingRow = {
  id: "bk_1",
  subject: "Test Meeting",
  fromEmail: "john.doe@acme.com",
  mailboxId: "mb_1",
  attendeeEmails: ["attendee@example.com"],
  startTime: new Date("2026-03-15T14:30:00.000Z").toISOString(),
  duration: 45,
  timezone: "America/New_York",
  meetLink: "https://meet.jit.si/custom-link",
  message: "Custom message",
  status: "SCHEDULED",
  includeUserAsGuest: false,
  createdAt: new Date().toISOString(),
  cancelledAt: null,
};

describe("useBookingForm", () => {
  // ─── Create mode (no initialData) ───────────────────────────────────────

  describe("create mode", () => {
    it("should initialize with default empty state", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      expect(result.current.isEdit).toBe(false);
      expect(result.current.mailboxId).toBe("");
      expect(result.current.toEmails).toEqual([]);
      expect(result.current.emailInput).toBe("");
      expect(result.current.duration).toBe("30");
      expect(result.current.includeUserAsGuest).toBe(true);
    });

    it("should set default timezone to user timezone", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      expect(result.current.timezone).toBe(userTz);
    });

    it("should set selectedDate to tomorrow", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      const now = new Date();
      const tomorrow = new Date(now);
      tomorrow.setDate(tomorrow.getDate() + 1);

      expect(result.current.selectedDate).toBeDefined();
      if (result.current.selectedDate) {
        expect(result.current.selectedDate.getDate()).toBe(tomorrow.getDate());
      }
    });

    it("should default message to template text", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      expect(result.current.message).toContain("I hope this message finds you well");
      expect(result.current.message).toContain("Best regards");
    });

    it("should have empty meetLink when no mailbox selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      // No mailbox selected yet, meetLink should be empty
      expect(result.current.meetLink).toBe("");
    });

    it("should have empty subject when no mailbox selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      expect(result.current.subject).toBe("");
    });
  });

  // ─── Edit mode (with initialData) ──────────────────────────────────────

  describe("edit mode", () => {
    it("should initialize from initialData", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData: initialBooking }),
      );

      expect(result.current.isEdit).toBe(true);
      expect(result.current.mailboxId).toBe("mb_1");
      expect(result.current.toEmails).toEqual(["attendee@example.com"]);
      expect(result.current.subject).toBe("Test Meeting");
      expect(result.current.duration).toBe("45");
      expect(result.current.meetLink).toBe("https://meet.jit.si/custom-link");
      expect(result.current.message).toBe("Custom message");
      expect(result.current.timezone).toBe("America/New_York");
      expect(result.current.includeUserAsGuest).toBe(false);
    });

    it("should parse startTime into hour and minute", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData: initialBooking }),
      );

      const startDt = new Date(initialBooking.startTime);
      expect(result.current.hour).toBe(startDt.getHours().toString());
      expect(result.current.minute).toBe(
        startDt.getMinutes().toString().padStart(2, "0"),
      );
    });

    it("should not auto-generate subject in edit mode", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData: initialBooking }),
      );

      // Subject should remain as initialData, not auto-generated
      expect(result.current.subject).toBe("Test Meeting");
    });

    it("should not auto-generate meetLink in edit mode", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData: initialBooking }),
      );

      expect(result.current.meetLink).toBe("https://meet.jit.si/custom-link");
    });
  });

  // ─── State setters ─────────────────────────────────────────────────────

  describe("state setters", () => {
    it("should update mailboxId", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxId("mb_2");
      });

      expect(result.current.mailboxId).toBe("mb_2");
    });

    it("should update toEmails", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setToEmails(["a@b.com", "c@d.com"]);
      });

      expect(result.current.toEmails).toEqual(["a@b.com", "c@d.com"]);
    });

    it("should update emailInput", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setEmailInput("new@email.com");
      });

      expect(result.current.emailInput).toBe("new@email.com");
    });

    it("should update duration", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setDuration("60");
      });

      expect(result.current.duration).toBe("60");
    });

    it("should update message", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMessage("Custom message");
      });

      expect(result.current.message).toBe("Custom message");
    });

    it("should update timezone", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setTimezone("Europe/London");
      });

      expect(result.current.timezone).toBe("Europe/London");
    });

    it("should update includeUserAsGuest", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setIncludeUserAsGuest(false);
      });

      expect(result.current.includeUserAsGuest).toBe(false);
    });

    it("should update selectedDate", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      const newDate = new Date("2026-04-01");
      act(() => {
        result.current.setSelectedDate(newDate);
      });

      expect(result.current.selectedDate).toBe(newDate);
    });

    it("should update hour and minute", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setHour("15");
        result.current.setMinute("45");
      });

      expect(result.current.hour).toBe("15");
      expect(result.current.minute).toBe("45");
    });

    it("should toggle mailboxOpen", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxOpen(true);
      });

      expect(result.current.mailboxOpen).toBe(true);
    });
  });

  // ─── selectedMailbox ───────────────────────────────────────────────────

  describe("selectedMailbox", () => {
    it("should be undefined when no mailbox is selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      expect(result.current.selectedMailbox).toBeUndefined();
    });

    it("should return the correct mailbox when selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxId("mb_2");
      });

      expect(result.current.selectedMailbox?.emailAddress).toBe("jane.smith@corp.io");
    });
  });

  // ─── Auto-generate subject ─────────────────────────────────────────────

  describe("auto-generate subject", () => {
    it("should auto-generate subject when mailbox is selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxId("mb_1");
      });

      // Subject should contain "Invitation from" pattern
      expect(result.current.subject).toContain("Invitation from");
      expect(result.current.subject).toContain("Acme");
    });

    it("should stop auto-generating when subject is manually edited", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setSubjectManuallyEdited(true);
        result.current.setSubject("My Custom Subject");
      });

      act(() => {
        result.current.setMailboxId("mb_1");
      });

      expect(result.current.subject).toBe("My Custom Subject");
    });
  });

  // ─── Auto-generate meetLink ─────────────────────────────────────────────

  describe("auto-generate meetLink", () => {
    it("should auto-generate Jitsi link when mailbox is selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxId("mb_1");
      });

      expect(result.current.meetLink).toContain("https://meet.jit.si/meeting-");
      expect(result.current.meetLink).toContain("johndoeacmecom");
    });

    it("should stop auto-generating when meetLink is manually edited", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMeetLinkManuallyEdited(true);
        result.current.setMeetLink("https://zoom.us/my-meeting");
      });

      act(() => {
        result.current.setMailboxId("mb_1");
      });

      expect(result.current.meetLink).toBe("https://zoom.us/my-meeting");
    });
  });

  // ─── getStartTimeISO ──────────────────────────────────────────────────

  describe("getStartTimeISO", () => {
    it("should return ISO string when date and hour are set", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setSelectedDate(new Date("2026-03-01"));
        result.current.setHour("10");
        result.current.setMinute("30");
      });

      const iso = result.current.getStartTimeISO();
      expect(iso).toBeTruthy();
      const parsed = new Date(iso);
      expect(parsed.getHours()).toBe(10);
      expect(parsed.getMinutes()).toBe(30);
    });

    it("should return empty string when no date", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setSelectedDate(undefined);
      });

      expect(result.current.getStartTimeISO()).toBe("");
    });

    it("should return empty string when no hour", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setHour("");
      });

      expect(result.current.getStartTimeISO()).toBe("");
    });
  });
});
