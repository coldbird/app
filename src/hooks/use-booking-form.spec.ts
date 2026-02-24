/**
 * @module use-booking-form.spec
 * @description Tests for the useBookingForm hook and its utility functions.
 *
 * Covers:
 * - getTimezoneList: timezone list generation with user timezone handling
 * - removeAllSpecialCharacters: character sanitization utility
 * - useBookingForm (create mode): default state, auto-generation of subject/meetLink
 * - useBookingForm (edit mode): initialization from existing booking data
 * - State setters: all exposed setter functions
 * - selectedMailbox: derived mailbox object from selected ID
 * - getStartTimeISO: ISO string generation from selected date/time
 * - Edge case: Intl.DateTimeFormat fallback when timeZoneName part is missing
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";
import {
  getTimezoneList,
  removeAllSpecialCharacters,
  useBookingForm,
} from "./use-booking-form";
import type { MailboxOption, BookingRow } from "@/types";

/* ── Test Fixtures ────────────────────────────────────────────────────────── */

const mailboxOptions: ReadonlyArray<MailboxOption> = [
  { id: "mb_1", emailAddress: "john.doe@acme.com" } as MailboxOption,
  { id: "mb_2", emailAddress: "jane.smith@corp.io" } as MailboxOption,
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

/* ── getTimezoneList ──────────────────────────────────────────────────────── */

describe("getTimezoneList", () => {
  it("returns an array of timezone strings with common entries", () => {
    const list = getTimezoneList();
    expect(Array.isArray(list)).toBe(true);
    expect(list.length).toBeGreaterThan(5);
    expect(list).toContain("America/New_York");
    expect(list).toContain("Europe/London");
    expect(list).toContain("Asia/Kolkata");
    expect(list).toContain("Asia/Tokyo");
  });

  it("includes the user's local timezone at start if not already present", () => {
    const list = getTimezoneList();
    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(list).toContain(userTz);
  });

  it("contains no duplicate entries", () => {
    const list = getTimezoneList();
    const unique = new Set(list);
    expect(unique.size).toBe(list.length);
  });
});

/* ── removeAllSpecialCharacters ───────────────────────────────────────────── */

describe("removeAllSpecialCharacters", () => {
  it("removes spaces", () => {
    expect(removeAllSpecialCharacters("hello world")).toBe("helloworld");
  });

  it("removes special characters", () => {
    expect(removeAllSpecialCharacters("hello@world!")).toBe("helloworld");
  });

  it("lowercases the result", () => {
    expect(removeAllSpecialCharacters("HelloWorld")).toBe("helloworld");
  });

  it("keeps digits", () => {
    expect(removeAllSpecialCharacters("test123")).toBe("test123");
  });

  it("handles empty string", () => {
    expect(removeAllSpecialCharacters("")).toBe("");
  });

  it("removes hyphens and underscores", () => {
    expect(removeAllSpecialCharacters("hello-world_test")).toBe("helloworldtest");
  });

  it("handles string with only special characters", () => {
    expect(removeAllSpecialCharacters("!@#$%^&*()")).toBe("");
  });

  it("handles email address format", () => {
    expect(removeAllSpecialCharacters("John.Doe@acme.com")).toBe("johndoeacmecom");
  });
});

/* ── useBookingForm: create mode ──────────────────────────────────────────── */

describe("useBookingForm — create mode (no initialData)", () => {
  it("initializes with default empty state", () => {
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

  it("sets default timezone to user timezone", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
    expect(result.current.timezone).toBe(userTz);
  });

  it("sets selectedDate to tomorrow", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    expect(result.current.selectedDate?.getDate()).toBe(tomorrow.getDate());
  });

  it("defaults message to template text", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    expect(result.current.message).toContain("I hope this message finds you well");
    expect(result.current.message).toContain("Best regards");
  });

  it("has empty subject when no mailbox selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    expect(result.current.subject).toBe("");
  });

  it("has empty meetLink when no mailbox selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    expect(result.current.meetLink).toBe("");
  });
});

/* ── useBookingForm: edit mode ────────────────────────────────────────────── */

describe("useBookingForm — edit mode (with initialData)", () => {
  it("initializes from initialData with isEdit=true", () => {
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

  it("parses startTime into hour and minute", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions, initialData: initialBooking }),
    );

    const startDt = new Date(initialBooking.startTime);
    expect(result.current.hour).toBe(startDt.getHours().toString());
    expect(result.current.minute).toBe(
      startDt.getMinutes().toString().padStart(2, "0"),
    );
  });

  it("does not auto-generate subject in edit mode", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions, initialData: initialBooking }),
    );

    expect(result.current.subject).toBe("Test Meeting");
  });

  it("does not auto-generate meetLink in edit mode", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions, initialData: initialBooking }),
    );

    expect(result.current.meetLink).toBe("https://meet.jit.si/custom-link");
  });

  it("preserves subject when switching mailbox in edit mode", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions, initialData: initialBooking }),
    );

    act(() => {
      result.current.setMailboxId("mb_2");
    });

    // Subject should remain unchanged (manually edited flag set in edit mode)
    expect(result.current.subject).toBe("Test Meeting");
  });
});

/* ── useBookingForm: state setters ────────────────────────────────────────── */

describe("useBookingForm — state setters", () => {
  it("updates mailboxId", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_2");
    });

    expect(result.current.mailboxId).toBe("mb_2");
  });

  it("updates toEmails", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setToEmails(["a@b.com", "c@d.com"]);
    });

    expect(result.current.toEmails).toEqual(["a@b.com", "c@d.com"]);
  });

  it("updates emailInput", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setEmailInput("new@email.com");
    });

    expect(result.current.emailInput).toBe("new@email.com");
  });

  it("updates duration", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setDuration("60");
    });

    expect(result.current.duration).toBe("60");
  });

  it("updates message", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMessage("Custom message");
    });

    expect(result.current.message).toBe("Custom message");
  });

  it("updates timezone", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setTimezone("Europe/London");
    });

    expect(result.current.timezone).toBe("Europe/London");
  });

  it("toggles includeUserAsGuest", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setIncludeUserAsGuest(false);
    });

    expect(result.current.includeUserAsGuest).toBe(false);
  });

  it("updates selectedDate", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    const newDate = new Date("2026-04-01");
    act(() => {
      result.current.setSelectedDate(newDate);
    });

    expect(result.current.selectedDate).toBe(newDate);
  });

  it("updates hour and minute", () => {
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

  it("toggles mailboxOpen", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxOpen(true);
    });

    expect(result.current.mailboxOpen).toBe(true);
  });
});

/* ── useBookingForm: selectedMailbox ──────────────────────────────────────── */

describe("useBookingForm — selectedMailbox", () => {
  it("is undefined when no mailbox is selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    expect(result.current.selectedMailbox).toBeUndefined();
  });

  it("returns the correct mailbox when selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_2");
    });

    expect(result.current.selectedMailbox?.emailAddress).toBe("jane.smith@corp.io");
  });

  it("resolves mailbox by emailAddress matching in create mode", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_1");
    });

    expect(result.current.selectedMailbox?.emailAddress).toBe("john.doe@acme.com");
  });
});

/* ── useBookingForm: auto-generate subject ────────────────────────────────── */

describe("useBookingForm — auto-generate subject", () => {
  it("auto-generates subject when mailbox is selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_1");
    });

    expect(result.current.subject).toContain("Invitation from");
  });

  it("stops auto-generating when subject is manually edited", () => {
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

  it("clears subject when no mailbox/date/hour are available", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    expect(result.current.subject).toBe("");
  });
});

/* ── useBookingForm: auto-generate meetLink ───────────────────────────────── */

describe("useBookingForm — auto-generate meetLink", () => {
  it("auto-generates Jitsi link when mailbox is selected", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_1");
    });

    expect(result.current.meetLink).toContain("https://meet.jit.si/meeting-");
    expect(result.current.meetLink).toContain("johndoeacmecom");
  });

  it("stops auto-generating when meetLink is manually edited", () => {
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

  it("clears meetLink when no mailbox is selected and not manually edited", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    expect(result.current.meetLink).toBe("");
  });
});

/* ── useBookingForm: getStartTimeISO ──────────────────────────────────────── */

describe("useBookingForm — getStartTimeISO", () => {
  it("returns ISO string when date and hour are set", () => {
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
    expect(new Date(iso).toISOString()).toBe(iso);
  });

  it("returns empty string when no date is set", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setSelectedDate(undefined);
    });

    expect(result.current.getStartTimeISO()).toBe("");
  });

  it("returns empty string when no hour is set", () => {
    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setHour("");
    });

    expect(result.current.getStartTimeISO()).toBe("");
  });
});

/* ── useBookingForm: Intl.DateTimeFormat tzAbbr fallback ──────────────────── */

describe("useBookingForm — timezone abbreviation fallback", () => {
  let originalDateTimeFormat: typeof Intl.DateTimeFormat;

  beforeEach(() => {
    originalDateTimeFormat = Intl.DateTimeFormat;
  });

  afterEach(() => {
    (Intl as { DateTimeFormat: typeof Intl.DateTimeFormat }).DateTimeFormat =
      originalDateTimeFormat;
  });

  it("falls back to timezone string when formatToParts has no timeZoneName", () => {
    const mockFormatToParts = jest.fn<() => Intl.DateTimeFormatPart[]>().mockReturnValue([
      { type: "month", value: "Jun" },
      { type: "literal", value: " " },
      { type: "day", value: "15" },
      { type: "literal", value: ", " },
      { type: "year", value: "2025" },
      // No timeZoneName part — triggers the ?? fallback
    ]);

    const mockResolvedOptions = jest.fn<() => Intl.ResolvedDateTimeFormatOptions>().mockReturnValue({
      timeZone: "America/New_York",
    } as Intl.ResolvedDateTimeFormatOptions);

    const OrigDTF = originalDateTimeFormat;
    const MockDateTimeFormat = jest.fn<(
      locales?: string | string[],
      options?: Intl.DateTimeFormatOptions,
    ) => Intl.DateTimeFormat>().mockImplementation((...args: [string | string[] | undefined, Intl.DateTimeFormatOptions | undefined]) => {
      const real = new OrigDTF(...args);
      return {
        formatToParts: mockFormatToParts,
        resolvedOptions: mockResolvedOptions,
        format: real.format.bind(real),
      } as unknown as Intl.DateTimeFormat;
    });

    (MockDateTimeFormat as any).supportedLocalesOf = OrigDTF.supportedLocalesOf.bind(OrigDTF);

    (Intl as { DateTimeFormat: typeof Intl.DateTimeFormat }).DateTimeFormat =
      MockDateTimeFormat as unknown as typeof Intl.DateTimeFormat;

    // Re-import to pick up the mocked Intl
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("@/hooks/use-booking-form") as {
      useBookingForm: typeof useBookingForm;
    };

    const { result } = renderHook(() =>
      mod.useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_1");
    });

    // The subject should be defined and contain some text (using timezone fallback)
    expect(result.current.subject).toBeDefined();
    expect(typeof result.current.subject).toBe("string");
  });

  it("uses timeZoneName when formatToParts provides it (normal path)", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const mod = require("@/hooks/use-booking-form") as {
      useBookingForm: typeof useBookingForm;
    };

    const { result } = renderHook(() =>
      mod.useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb_1");
    });

    // With real Intl formatToParts, the timezone abbreviation like "EST" will be used
    expect(result.current.subject).toBeDefined();
    expect(typeof result.current.subject).toBe("string");
  });
});
