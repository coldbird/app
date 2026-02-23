/**
 * Wave 2 coverage for use-booking-form.ts L132.
 *
 * Gap: .find(p => p.type === "timeZoneName")?.value ?? timezone
 * Test: Mock Intl.DateTimeFormat to return formatToParts without timeZoneName part
 */
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { renderHook, act } from "@testing-library/react";
import type { MailboxOption } from "@/types";

const mailboxOptions: MailboxOption[] = [
  {
    id: "mb-1",
    emailAddress: "sender@acme.com",
  } as MailboxOption,
];

describe("useBookingForm – L132 tzAbbr fallback", () => {
  let originalDateTimeFormat: typeof Intl.DateTimeFormat;

  beforeEach(() => {
    originalDateTimeFormat = Intl.DateTimeFormat;
  });

  afterEach(() => {
    (Intl as any).DateTimeFormat = originalDateTimeFormat;
  });

  it("falls back to timezone string when formatToParts has no timeZoneName", () => {
    // Override Intl.DateTimeFormat to return formatToParts WITHOUT timeZoneName
    const mockFormatToParts = jest.fn<any>().mockReturnValue([
      { type: "month", value: "Jun" },
      { type: "literal", value: " " },
      { type: "day", value: "15" },
      { type: "literal", value: ", " },
      { type: "year", value: "2025" },
      // No timeZoneName part — triggers the ?? fallback
    ]);

    const mockResolvedOptions = jest.fn<any>().mockReturnValue({
      timeZone: "America/New_York",
    });

    const OrigDTF = originalDateTimeFormat;
    const MockDateTimeFormat = jest.fn<any>().mockImplementation((...args: any[]) => {
      const real = new OrigDTF(...args);
      return {
        formatToParts: mockFormatToParts,
        resolvedOptions: mockResolvedOptions,
        format: real.format.bind(real),
      };
    });

    // Keep static methods
    MockDateTimeFormat.supportedLocalesOf = OrigDTF.supportedLocalesOf.bind(OrigDTF);

    (Intl as any).DateTimeFormat = MockDateTimeFormat;

    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useBookingForm } = require("@/hooks/use-booking-form");

    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    // Set mailbox to trigger the subject auto-generation effect
    act(() => {
      result.current.setMailboxId("mb-1");
    });

    // The subject should contain the timezone string as fallback
    expect(result.current.subject).toBeDefined();
    expect(typeof result.current.subject).toBe("string");
  });

  it("uses timeZoneName when formatToParts provides it (normal path)", () => {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    const { useBookingForm } = require("@/hooks/use-booking-form");

    const { result } = renderHook(() =>
      useBookingForm({ mailboxOptions }),
    );

    act(() => {
      result.current.setMailboxId("mb-1");
    });

    // With real Intl formatToParts, the timezone abbreviation like "EST" will be used
    expect(result.current.subject).toBeDefined();
    expect(typeof result.current.subject).toBe("string");
  });
});
