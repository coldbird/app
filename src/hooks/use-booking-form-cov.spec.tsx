/**
 * Coverage for useBookingForm hook.
 *
 * Targets: form validation branches, date handling, auto-generate subject/meet link
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";

// ── Navigation mock ───────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: jest.fn<any>(), refresh: jest.fn<any>() }),
  usePathname: () => "/dashboard/bookings",
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe("useBookingForm", () => {
  let useBookingForm: any;
  let getTimezoneList: any;
  let removeAllSpecialCharacters: any;

  beforeEach(async () => {
    const mod = await import("../hooks/use-booking-form");
    useBookingForm = mod.useBookingForm;
    getTimezoneList = mod.getTimezoneList;
    removeAllSpecialCharacters = mod.removeAllSpecialCharacters;
  });

  const mailboxOptions = [
    { id: "mb1", emailAddress: "john@acme.com", provider: "GSUITE" },
    { id: "mb2", emailAddress: "jane@corp.io", provider: "MICROSOFT365" },
  ] as const;

  // ── getTimezoneList ──────────────────────────────────────────

  describe("getTimezoneList", () => {
    it("returns a list of common timezones", () => {
      const list = getTimezoneList();
      expect(list.length).toBeGreaterThanOrEqual(17);
      expect(list).toContain("America/New_York");
      expect(list).toContain("Asia/Kolkata");
    });

    it("includes user timezone at the start if not in common list", () => {
      // The user's timezone from Intl should be in the list
      const list = getTimezoneList();
      const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
      expect(list).toContain(userTz);
    });
  });

  // ── removeAllSpecialCharacters ──────────────────────────────

  describe("removeAllSpecialCharacters", () => {
    it("removes special chars and lowercases", () => {
      expect(removeAllSpecialCharacters("John.Doe@acme.com")).toBe("johndoeacmecom");
    });

    it("handles empty string", () => {
      expect(removeAllSpecialCharacters("")).toBe("");
    });

    it("handles string with only special chars", () => {
      expect(removeAllSpecialCharacters("@#$%^&")).toBe("");
    });
  });

  // ── Hook: create mode ───────────────────────────────────────

  describe("create mode (no initialData)", () => {
    it("initializes with default values", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      expect(result.current.isEdit).toBe(false);
      expect(result.current.mailboxId).toBe("");
      expect(result.current.toEmails).toEqual([]);
      expect(result.current.emailInput).toBe("");
      expect(result.current.subject).toBe(""); // no mailbox selected yet
      expect(result.current.duration).toBe("30");
      expect(result.current.includeUserAsGuest).toBe(true);
      expect(result.current.timezone).toBe(Intl.DateTimeFormat().resolvedOptions().timeZone);
    });

    it("sets selectedDate to tomorrow", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      const tomorrow = new Date();
      tomorrow.setDate(tomorrow.getDate() + 1);
      expect(result.current.selectedDate?.getDate()).toBe(tomorrow.getDate());
    });

    it("allows setting mailbox ID", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxId("mb1");
      });

      expect(result.current.mailboxId).toBe("mb1");
      expect(result.current.selectedMailbox?.emailAddress).toBe("john@acme.com");
    });

    it("allows setting toEmails", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setToEmails(["a@b.com", "c@d.com"]);
      });

      expect(result.current.toEmails).toEqual(["a@b.com", "c@d.com"]);
    });

    it("allows toggling includeUserAsGuest", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setIncludeUserAsGuest(false);
      });

      expect(result.current.includeUserAsGuest).toBe(false);
    });

    it("allows setting duration", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setDuration("60");
      });

      expect(result.current.duration).toBe("60");
    });

    it("getStartTimeISO returns ISO string when date and hour set", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setSelectedDate(new Date("2026-03-15"));
        result.current.setHour("14");
        result.current.setMinute("30");
      });

      const iso = result.current.getStartTimeISO();
      expect(iso).toContain("2026-03-15");
    });

    it("getStartTimeISO returns empty string when no date", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setSelectedDate(undefined);
      });

      expect(result.current.getStartTimeISO()).toBe("");
    });

    it("auto-generates meet link when mailbox selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      act(() => {
        result.current.setMailboxId("mb1");
      });

      // Meet link should be generated based on email
      expect(result.current.meetLink).toContain("meet.jit.si");
      expect(result.current.meetLink).toContain("johnacmecom");
    });

    it("clears meet link when no mailbox selected", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions }),
      );

      // Initially no mailbox → empty meet link
      expect(result.current.meetLink).toBe("");
    });
  });

  // ── Hook: edit mode ─────────────────────────────────────────

  describe("edit mode (with initialData)", () => {
    const initialData = {
      id: "b1",
      subject: "Existing Meeting",
      fromEmail: "john@acme.com",
      mailboxId: "mb1",
      attendeeEmails: ["guest@example.com"],
      startTime: "2026-04-01T10:00:00.000Z",
      duration: 45,
      timezone: "Europe/London",
      meetLink: "https://meet.example.com/room",
      message: "Custom message",
      status: "SCHEDULED",
      includeUserAsGuest: false,
      createdAt: "2026-01-01T00:00:00.000Z",
      cancelledAt: null,
    };

    it("initializes with edit data", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData }),
      );

      expect(result.current.isEdit).toBe(true);
      expect(result.current.mailboxId).toBe("mb1");
      expect(result.current.toEmails).toEqual(["guest@example.com"]);
      expect(result.current.subject).toBe("Existing Meeting");
      expect(result.current.duration).toBe("45");
      expect(result.current.timezone).toBe("Europe/London");
      expect(result.current.meetLink).toBe("https://meet.example.com/room");
      expect(result.current.message).toBe("Custom message");
      expect(result.current.includeUserAsGuest).toBe(false);
    });

    it("preserves manually edited subject in edit mode", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData }),
      );

      // subjectManuallyEdited=true in edit mode, so auto-generate should not overwrite
      expect(result.current.subject).toBe("Existing Meeting");

      act(() => {
        result.current.setMailboxId("mb2");
      });

      // Subject should remain the same (manually edited flag set)
      expect(result.current.subject).toBe("Existing Meeting");
    });

    it("sets selectedDate from initialData.startTime", () => {
      const { result } = renderHook(() =>
        useBookingForm({ mailboxOptions, initialData }),
      );

      expect(result.current.selectedDate).toBeInstanceOf(Date);
      expect(result.current.hour).toBe(new Date("2026-04-01T10:00:00.000Z").getHours().toString());
    });
  });
});
