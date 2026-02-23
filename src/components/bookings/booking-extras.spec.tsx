import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children }: any) => <label>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ id, checked, onCheckedChange }: any) => (
    <input
      type="checkbox"
      id={id}
      checked={checked}
      onChange={(e: any) => onCheckedChange(e.target.checked)}
      data-testid="checkbox"
    />
  ),
}));
jest.mock("@/components/ui/calendar", () => ({
  Calendar: () => <div data-testid="calendar" />,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children }: any) => <div>{children}</div>,
  PopoverContent: ({ children }: any) => <div>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandEmpty: ({ children }: any) => <div>{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input {...props} />,
  CommandItem: ({ children, onSelect }: any) => (
    <div role="option" aria-selected={false} onClick={onSelect}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>{children}</div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: ({ placeholder }: any) => <span>{placeholder}</span>,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/shared", () => ({
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
}));
jest.mock("sonner", () => ({ toast: { error: jest.fn<any>(), success: jest.fn<any>() } }));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconCheck: () => <svg data-testid="icon-check" />,
  IconSelector: () => <svg data-testid="icon-selector" />,
  IconCalendar: () => <svg data-testid="icon-calendar" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconMail: () => <svg data-testid="icon-mail" />,
  IconPlus: () => <svg data-testid="icon-plus" />,
}));

// ── Dependency mocks ──────────────────────────────────────────
jest.mock("@/lib/validators/booking", () => ({
  BOOKING_DURATIONS: [15, 30, 45, 60],
}));
jest.mock("@/hooks/use-booking-form", () => ({
  getTimezoneList: () => ["America/New_York", "Europe/London", "Asia/Kolkata"],
}));
jest.mock("@/lib/utils", () => ({ errorFallback: (e: any, f: string) => e || f, boolText: (c: boolean, t: string, f: string) => c ? t : f, cn: (...args: any[]) => args.filter(Boolean).join(" ") }));

// ── Imports ───────────────────────────────────────────────────
import {
  FromEmailField,
  ToEmailsField,
  TimezoneDurationField,
  MeetingDetailsField,
} from "./booking-form-fields";

// ═════════════════════════════════════════════════════════════════
// FromEmailField
// ═════════════════════════════════════════════════════════════════

describe("FromEmailField", () => {
  const mailboxes = [
    { id: "m1", emailAddress: "alice@example.com" },
    { id: "m2", emailAddress: "bob@example.com" },
  ];

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders label and selected mailbox email", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxes}
        mailboxId="m1"
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={mailboxes[0]}
      />,
    );
    expect(screen.getByText("From Email *")).toBeDefined();
    expect(screen.getAllByText("alice@example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("shows placeholder when no mailbox selected", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxes}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
      />,
    );
    expect(screen.getByText("Select a mailbox...")).toBeDefined();
  });

  it("renders field errors when provided", () => {
    render(
      <FromEmailField
        mailboxOptions={mailboxes}
        mailboxId=""
        mailboxOpen={false}
        onMailboxIdChange={jest.fn<any>()}
        onMailboxOpenChange={jest.fn<any>()}
        selectedMailbox={undefined}
        fieldErrors={["Mailbox is required"]}
      />,
    );
    expect(screen.getByTestId("field-error").textContent).toBe("Mailbox is required");
  });
});

// ═════════════════════════════════════════════════════════════════
// ToEmailsField
// ═════════════════════════════════════════════════════════════════

describe("ToEmailsField", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("renders To Email label and input", () => {
    render(
      <ToEmailsField
        toEmails={[]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("To Email(s) *")).toBeDefined();
    expect(screen.getByPlaceholderText("Enter email and press Enter")).toBeDefined();
  });

  it("renders existing email badges", () => {
    render(
      <ToEmailsField
        toEmails={["a@b.com", "c@d.com"]}
        emailInput=""
        onToEmailsChange={jest.fn<any>()}
        onEmailInputChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("a@b.com")).toBeDefined();
    expect(screen.getByText("c@d.com")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════
// TimezoneDurationField
// ═════════════════════════════════════════════════════════════════

describe("TimezoneDurationField", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  it("renders timezone and duration labels", () => {
    render(
      <TimezoneDurationField
        timezone="America/New_York"
        duration="30"
        onTimezoneChange={jest.fn<any>()}
        onDurationChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Timezone")).toBeDefined();
    expect(screen.getByText("Duration")).toBeDefined();
  });

  it("renders duration options (15, 30, 45, 60 minutes)", () => {
    render(
      <TimezoneDurationField
        timezone="America/New_York"
        duration="30"
        onTimezoneChange={jest.fn<any>()}
        onDurationChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("15 minutes")).toBeDefined();
    expect(screen.getByText("60 minutes")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════
// MeetingDetailsField
// ═════════════════════════════════════════════════════════════════

describe("MeetingDetailsField", () => {
  const baseProps = {
    meetLink: "https://meet.jit.si/test",
    subject: "Test Meeting",
    message: "Hello!",
    includeUserAsGuest: false,
    onMeetLinkChange: jest.fn<any>(),
    onMeetLinkManualEdit: jest.fn<any>(),
    onSubjectChange: jest.fn<any>(),
    onSubjectManualEdit: jest.fn<any>(),
    onMessageChange: jest.fn<any>(),
    onIncludeGuestChange: jest.fn<any>(),
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders meeting link, subject, message fields", () => {
    render(<MeetingDetailsField {...baseProps} />);
    expect(screen.getByText("Meeting Link *")).toBeDefined();
    expect(screen.getByText("Subject")).toBeDefined();
    expect(screen.getByText("Message (optional)")).toBeDefined();
  });

  it("renders add-me-as-guest checkbox", () => {
    render(<MeetingDetailsField {...baseProps} />);
    expect(screen.getByText("Add me as a guest")).toBeDefined();
    expect(screen.getByTestId("checkbox")).toBeDefined();
  });

  it("displays field errors for meeting link", () => {
    render(
      <MeetingDetailsField
        {...baseProps}
        meetLinkErrors={["Meeting link is required"]}
      />,
    );
    expect(screen.getByText("Meeting link is required")).toBeDefined();
  });
});
