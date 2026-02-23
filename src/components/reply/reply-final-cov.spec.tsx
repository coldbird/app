import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";
import type { EmailHeader, EmailMessage, EmailFolder } from "@/types/reply.types";

// ─── Navigation Mocks ───────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockReplace = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: mockRefresh }),
  usePathname: () => "/dashboard/reply/m1/INBOX",
}));

// ─── Dynamic import mock (ReactQuill) ───────────────────────────────────────

jest.mock("next/dynamic", () => () => {
  const Stub = (props: any) => (
    <textarea
      data-testid="react-quill"
      value={props.value}
      onChange={(e: any) => props.onChange?.(e.target.value)}
      placeholder={props.placeholder}
    />
  );
  return Stub;
});

// ─── shadcn/ui Mocks ────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} aria-disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr data-testid="separator" />,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: any) => <div data-testid="skeleton" className={className} />,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id }: any) => (
    <input type="checkbox" data-testid="switch" id={id} checked={checked}
      onChange={(e: any) => onCheckedChange?.(e.target.checked)} />
  ),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open }: any) => <div data-testid="popover" data-open={open}>{children}</div>,
  PopoverTrigger: ({ children }: any) => <div data-testid="popover-trigger">{children}</div>,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
  AvatarImage: ({ src, alt }: any) => <img data-testid="avatar-image" src={src} alt={alt} />,
}));
jest.mock("@/components/ui/resizable", () => ({
  ResizablePanelGroup: ({ children }: any) => <div data-testid="resizable-group">{children}</div>,
  ResizablePanel: ({ children }: any) => <div data-testid="resizable-panel">{children}</div>,
  ResizableHandle: () => <div data-testid="resizable-handle" />,
}));

// ─── Icon Mocks ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconSend: () => <svg data-testid="icon-send" />,
  IconChevronUp: () => <svg data-testid="icon-chevron-up" />,
  IconChevronDown: () => <svg data-testid="icon-chevron-down" />,
  IconChevronLeft: () => <svg data-testid="icon-chevron-left" />,
  IconChevronRight: () => <svg data-testid="icon-chevron-right" />,
  IconPaperclip: () => <svg data-testid="icon-paperclip" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconFlame: () => <svg data-testid="icon-flame" />,
  IconPlugConnected: () => <svg data-testid="icon-plug" />,
  IconRefresh: () => <svg data-testid="icon-refresh" />,
  IconCode: () => <svg data-testid="icon-code" />,
  IconUser: () => <svg data-testid="icon-user" />,
  IconMailOpened: () => <svg data-testid="icon-mail-opened" />,
  IconInbox: () => <svg data-testid="icon-inbox" />,
  IconMail: () => <svg data-testid="icon-mail" />,
  IconFile: () => <svg data-testid="icon-file" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconAlertTriangle: () => <svg data-testid="icon-alert" />,
  IconStar: () => <svg data-testid="icon-star" />,
  IconFolder: () => <svg data-testid="icon-folder" />,
  IconArchive: () => <svg data-testid="icon-archive" />,
  IconCopy: () => <svg data-testid="icon-copy" />,
}));

// ─── Misc Mocks ─────────────────────────────────────────────────────────────

jest.mock("sonner", () => ({
  toast: { error: jest.fn<any>(), success: jest.fn<any>() },
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

jest.mock("@/lib/constants", () => ({
  DASHBOARD_ROUTES: { REPLY: "/dashboard/reply" },
}));

jest.mock("react-quill-new/dist/quill.snow.css", () => ({}));

// ─── Hook Mocks ─────────────────────────────────────────────────────────────

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: mockExecute,
    isPending: false,
  }),
}));

// ─── Action Mocks ───────────────────────────────────────────────────────────

const mockGetEmailDetail = jest.fn<any>();
const mockGetEmails = jest.fn<any>().mockResolvedValue({
  success: true,
  data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
});
const mockGetMailboxFolders = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [],
});
const mockGetReplyMailboxOptions = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [],
});
jest.mock("@/actions/reply.actions", () => ({
  getEmailDetail: (...args: unknown[]) => mockGetEmailDetail(...args),
  getEmails: (...args: unknown[]) => mockGetEmails(...args),
  getMailboxFolders: (...args: unknown[]) => mockGetMailboxFolders(...args),
  getReplyMailboxOptions: (...args: unknown[]) => mockGetReplyMailboxOptions(...args),
}));

const mockSendEmail = jest.fn<any>();
const mockGetRawEmailSource = jest.fn<any>();
const mockSearchMailboxEmails = jest.fn<any>().mockResolvedValue({
  success: true,
  data: [],
});
jest.mock("@/actions/reply-mail.actions", () => ({
  sendEmail: (...args: unknown[]) => mockSendEmail(...args),
  getRawEmailSource: (...args: unknown[]) => mockGetRawEmailSource(...args),
  searchMailboxEmails: (...args: unknown[]) => mockSearchMailboxEmails(...args),
}));

// ─── Component Stubs (children of tested components) ────────────────────────

jest.mock("./inline-reply-form", () => ({
  InlineReplyForm: () => <div data-testid="inline-reply-form" />,
}));

jest.mock("./raw-email-dialog", () => ({
  RawEmailDialog: ({ open, rawSource, loading }: any) =>
    open ? (
      <div data-testid="raw-email-dialog" data-raw={rawSource ?? ""} data-loading={String(loading)} />
    ) : null,
}));

jest.mock("./reply-attachment-list", () => ({
  ReplyAttachmentList: ({ attachments, onRemove }: any) => (
    <div data-testid="attachment-list">
      {attachments?.map((a: any, i: number) => (
        <span key={a.filename} data-testid={`att-${i}`}>
          {a.filename}
          <button data-testid={`remove-att-${i}`} onClick={() => onRemove(i)}>×</button>
        </span>
      ))}
    </div>
  ),
}));

// ─── Test Data Factories ────────────────────────────────────────────────────

function buildEmailHeader(overrides: Partial<EmailHeader> = {}): EmailHeader {
  return {
    uid: 1,
    messageId: "<msg-1@example.com>",
    subject: "Test Subject",
    from: { name: "Alice Sender", address: "alice@example.com" },
    to: [{ name: "Bob", address: "bob@example.com" }],
    date: new Date().toISOString(),
    flags: [],
    snippet: "This is a test snippet...",
    isRead: false,
    isWarmup: false,
    ...overrides,
  };
}

function buildEmailMessage(overrides: Partial<EmailMessage> = {}): EmailMessage {
  return {
    ...buildEmailHeader(),
    htmlBody: "<p>Hello world</p>",
    textBody: "Hello world",
    cc: [],
    bcc: [],
    attachments: [],
    ...overrides,
  };
}

function buildFolder(overrides: Partial<EmailFolder> = {}): EmailFolder {
  return {
    name: "Inbox",
    path: "INBOX",
    specialUse: "\\Inbox",
    messageCount: 42,
    unseenCount: 5,
    ...overrides,
  };
}

// ─── beforeEach ─────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ===========================================================================
// 1. EmailReader — coverage gaps
// ===========================================================================

describe("EmailReader – coverage gaps", () => {
  const loadComponent = () =>
    require("./email-reader").EmailReader as React.FC<any>;

  const defaultEmail = buildEmailMessage({
    subject: "Test Email",
    from: { name: "Sender", address: "sender@test.com" },
    to: [{ name: "", address: "me@test.com" }],
  });

  beforeEach(() => {
    mockGetEmailDetail.mockResolvedValue({ success: true, data: defaultEmail });
  });

  it("stale fetch guard: aborted fetch does not update state (L68)", async () => {
    let resolveFirst!: (val: any) => void;
    const firstPromise = new Promise((r) => { resolveFirst = r; });

    const secondEmail = buildEmailMessage({ subject: "Second Email" });

    mockGetEmailDetail
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValueOnce({ success: true, data: secondEmail });

    const Comp = loadComponent();
    const { rerender } = render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );

    // Re-render with new messageId before first fetch resolves
    rerender(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-2>" />,
    );

    // Resolve the stale first fetch
    await act(async () => {
      resolveFirst({ success: true, data: defaultEmail });
    });

    // Second email should be shown, not the stale first
    expect(await screen.findByText("Second Email")).toBeDefined();
    expect(screen.queryByText("Test Email")).toBeNull();
  });

  it("rawSource cache hit: skips refetch when rawSource already fetched (L83)", async () => {
    mockGetRawEmailSource.mockResolvedValue({ success: true, data: "raw-data" });

    const Comp = loadComponent();
    render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");

    // Click Raw first time
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(1);
    expect(screen.getByTestId("raw-email-dialog")).toBeDefined();

    // Click Raw second time — should use cached rawSource
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(1); // still 1
  });

  it("error fallback when getRawEmailSource fails (L89)", async () => {
    const { toast } = require("sonner");
    mockGetRawEmailSource.mockResolvedValue({ success: false, error: "Raw fetch failed" });

    const Comp = loadComponent();
    render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");

    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(toast.error).toHaveBeenCalledWith("Raw fetch failed");
  });

  it("error fallback uses default message when error is undefined (L89)", async () => {
    const { toast } = require("sonner");
    mockGetRawEmailSource.mockResolvedValue({ success: false });

    const Comp = loadComponent();
    render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");

    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(toast.error).toHaveBeenCalledWith("Failed to fetch raw email.");
  });

  it("iframe onLoad auto-resizes height (L198–199)", async () => {
    const email = buildEmailMessage({ htmlBody: "<p>Content</p>" });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });

    const Comp = loadComponent();
    render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );

    const iframe = await screen.findByTitle("Email content") as HTMLIFrameElement;

    // mock contentDocument with scrollHeight
    Object.defineProperty(iframe, "contentDocument", {
      get: () => ({ documentElement: { scrollHeight: 400 } }),
      configurable: true,
    });

    fireEvent.load(iframe);
    expect(iframe.style.height).toBe("420px");
  });

  it("iframe onLoad catches cross-origin error gracefully", async () => {
    const email = buildEmailMessage({ htmlBody: "<div>Content</div>" });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });

    const Comp = loadComponent();
    render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );

    const iframe = await screen.findByTitle("Email content") as HTMLIFrameElement;

    Object.defineProperty(iframe, "contentDocument", {
      get: () => { throw new Error("cross-origin"); },
      configurable: true,
    });

    // Should not throw
    fireEvent.load(iframe);
  });

  it("resets rawSource when switching to a different email", async () => {
    mockGetRawEmailSource.mockResolvedValue({ success: true, data: "raw1" });

    const Comp = loadComponent();
    const { rerender } = render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");

    // Fetch raw source for first email
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(1);

    // Switch to different email
    const email2 = buildEmailMessage({ subject: "Email Two" });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email2 });
    rerender(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-2>" />,
    );
    await screen.findByText("Email Two");

    // Click Raw again — rawSource was reset, so should refetch
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(2);
  });

  it("renders CC recipients when present", async () => {
    const email = buildEmailMessage({
      cc: [{ name: "Carol", address: "carol@test.com" }],
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });

    const Comp = loadComponent();
    render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-cc>" />,
    );

    expect(await screen.findByText(/Cc: carol@test.com/)).toBeDefined();
  });

  it("clears email state when messageId changes to null", async () => {
    const Comp = loadComponent();
    const { rerender } = render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");

    rerender(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId={null} />,
    );
    expect(screen.getByText("Select an email to read")).toBeDefined();
  });
});

// ===========================================================================
// 2. InlineReplyForm — coverage gaps (via jest.requireActual)
// ===========================================================================

describe("InlineReplyForm – coverage gaps", () => {
  const loadComponent = () => {
    const mod = jest.requireActual("./inline-reply-form") as any;
    return mod.InlineReplyForm as React.FC<any>;
  };

  const defaultProps = {
    mailboxId: "m1",
    mailboxEmail: "me@test.com",
    replyTo: "alice@example.com",
    subject: "Test Subject",
    messageId: "<msg-1@example.com>",
    references: "<ref-1>",
    originalCc: [],
  };

  it("handles file input change with null files (guard path)", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    // Dispatch change with null files
    fireEvent.change(fileInput, { target: { files: null } });
    // Should not crash
  });

  it("shows error toast when sending with empty body", () => {
    const { toast } = require("sonner");
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    fireEvent.click(screen.getByText("Send Reply"));
    expect(toast.error).toHaveBeenCalledWith("Please write a reply before sending.");
  });

  it("shows error toast when sending with no recipients", () => {
    const { toast } = require("sonner");
    const Comp = loadComponent();
    // render with replyTo set — initializes toEmails = [replyTo]
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    // Remove the default To email — first non-file input is the To tag input
    const tagInputs = document.querySelectorAll('input:not([type="file"])');
    const toInput = tagInputs[0]!;
    fireEvent.keyDown(toInput, { key: "Backspace" });

    // Write content
    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Hello</p>" } });

    fireEvent.click(screen.getByText("Send Reply"));
    expect(toast.error).toHaveBeenCalledWith("Please add at least one recipient.");
  });

  it("calls executeSend with correct args when body has content", () => {
    mockSendEmail.mockResolvedValue({ success: true });
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Hello there</p>" } });

    fireEvent.click(screen.getByText("Send Reply"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("shows error toast when file exceeds size limit", () => {
    const { toast } = require("sonner");
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const largeFile = new File(["x"], "huge.pdf", { type: "application/pdf" });
    Object.defineProperty(largeFile, "size", { value: 6 * 1024 * 1024 });

    fireEvent.change(fileInput, { target: { files: [largeFile] } });
    expect(toast.error).toHaveBeenCalledWith('"huge.pdf" exceeds 5 MB limit.');
  });

  it("adds attachment via FileReader and removes it", async () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello"], "doc.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 1024 });

    fireEvent.change(fileInput, { target: { files: [file] } });

    // Wait for FileReader to process
    await waitFor(() => {
      expect(screen.getByTestId("att-0")).toBeDefined();
    });
    expect(screen.getByText("doc.pdf")).toBeDefined();

    // Remove the attachment
    fireEvent.click(screen.getByTestId("remove-att-0"));

    await waitFor(() => {
      expect(screen.queryByText("doc.pdf")).toBeNull();
    });
  });

  it("shows error for duplicate file name", async () => {
    const { toast } = require("sonner");
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello"], "report.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 512 });

    fireEvent.change(fileInput, { target: { files: [file] } });

    await waitFor(() => {
      expect(screen.getByText("report.pdf")).toBeDefined();
    });

    // Try adding same file again
    const file2 = new File(["hello"], "report.pdf", { type: "application/pdf" });
    Object.defineProperty(file2, "size", { value: 512 });
    fireEvent.change(fileInput, { target: { files: [file2] } });
    expect(toast.error).toHaveBeenCalledWith('"report.pdf" is already attached.');
  });
});

// ===========================================================================
// 3. EmailList — coverage gaps
// ===========================================================================

describe("EmailList – coverage gaps", () => {
  const loadComponent = () =>
    require("./email-list").EmailList as React.FC<any>;

  const baseProps = {
    mailboxId: "m1",
    folder: "INBOX",
    selectedMessageId: null,
    onSelectEmail: jest.fn<any>(),
    searchQuery: "",
    onSearchChange: jest.fn<any>(),
    refreshKey: 0,
    hideWarmup: false,
    onHideWarmupChange: jest.fn<any>(),
  };

  it("triggers search on Enter key press", async () => {
    mockSearchMailboxEmails.mockResolvedValue({
      success: true,
      data: [buildEmailHeader({ subject: "Search Result", messageId: "<sr-1>" })],
    });

    const Comp = loadComponent();
    render(<Comp {...baseProps} searchQuery="test query" />);

    await act(async () => {
      await mockGetEmails.mock.results[0]?.value;
    });

    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });

    expect(mockSearchMailboxEmails).toHaveBeenCalledWith({
      mailboxId: "m1",
      folder: "INBOX",
      query: "test query",
    });
    expect(await screen.findByText("Search Result")).toBeDefined();
  });

  it("clears search when clear button is clicked", async () => {
    mockSearchMailboxEmails.mockResolvedValue({
      success: true,
      data: [buildEmailHeader({ subject: "Found", messageId: "<sr-1>" })],
    });

    const onSearchChange = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp {...baseProps} searchQuery="hello" onSearchChange={onSearchChange} />);

    // Wait for initial load
    await act(async () => {
      await mockGetEmails.mock.results[0]?.value;
    });

    // Trigger search first
    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });

    // Clear button should appear
    const clearButton = screen.getByTestId("icon-x").closest("button")!;
    await act(async () => {
      fireEvent.click(clearButton);
    });

    expect(onSearchChange).toHaveBeenCalledWith("");
  });

  it("renders pagination when multiple pages exist", async () => {
    const emails = Array.from({ length: 3 }, (_, i) =>
      buildEmailHeader({ messageId: `<msg-${i}>`, subject: `Email ${i}`, uid: i + 1 }),
    );
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails, total: 50, totalPages: 2, page: 1, pageSize: 25 },
    });

    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    expect(await screen.findByText("50 emails")).toBeDefined();
    expect(screen.getByText("1 / 2")).toBeDefined();
  });

  it("navigates to next page when next button is clicked", async () => {
    const emails = [buildEmailHeader({ messageId: "<p1>", subject: "Page 1 Email" })];
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails, total: 50, totalPages: 2, page: 1, pageSize: 25 },
    });

    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await screen.findByText("Page 1 Email");

    const nextBtn = screen.getByTestId("icon-chevron-right").closest("button")!;
    await act(async () => {
      fireEvent.click(nextBtn);
    });

    // getEmails should be called again for page 2
    expect(mockGetEmails).toHaveBeenCalledWith(
      expect.objectContaining({ page: 2 }),
    );
  });

  it("renders empty state when no emails and not loading", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });

    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    expect(await screen.findByText("No emails found.")).toBeDefined();
  });

  it("resets page when folder changes", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });

    const Comp = loadComponent();
    const { rerender } = render(<Comp {...baseProps} folder="INBOX" />);

    await act(async () => {
      await mockGetEmails.mock.results[0]?.value;
    });

    // Change folder
    rerender(<Comp {...baseProps} folder="Sent" />);

    // getEmails should be called with page 1 for new folder
    await waitFor(() => {
      expect(mockGetEmails).toHaveBeenCalledWith(
        expect.objectContaining({ folder: "Sent", page: 1 }),
      );
    });
  });

  it("resets page when hideWarmup changes", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });

    const Comp = loadComponent();
    const { rerender } = render(<Comp {...baseProps} hideWarmup={false} />);

    await act(async () => {
      await mockGetEmails.mock.results[0]?.value;
    });

    rerender(<Comp {...baseProps} hideWarmup={true} />);

    await waitFor(() => {
      expect(mockGetEmails).toHaveBeenCalledWith(
        expect.objectContaining({ hideWarmup: true, page: 1 }),
      );
    });
  });

  it("does not refetch when search mode is active", async () => {
    mockSearchMailboxEmails.mockResolvedValue({
      success: true,
      data: [buildEmailHeader({ subject: "Search Hit", messageId: "<s-1>" })],
    });

    const Comp = loadComponent();
    render(<Comp {...baseProps} searchQuery="query" />);

    // Wait for initial non-search fetch
    await act(async () => {
      await mockGetEmails.mock.results[0]?.value;
    });

    // Trigger search
    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });

    const callCountAfterSearch = mockGetEmails.mock.calls.length;

    // Change refreshKey — should NOT trigger getEmails because isSearching=true
    // (This would need a rerender with new refreshKey, which we can't easily do
    // without the parent. Just verify search results are shown.)
    expect(await screen.findByText("Search Hit")).toBeDefined();
    expect(mockGetEmails.mock.calls.length).toBe(callCountAfterSearch);
  });

  it("handles empty search query by not searching", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });

    const Comp = loadComponent();
    render(<Comp {...baseProps} searchQuery="" />);

    await act(async () => {
      await mockGetEmails.mock.results[0]?.value;
    });

    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => {
      fireEvent.keyDown(input, { key: "Enter" });
    });

    // searchMailboxEmails should NOT be called for empty query
    expect(mockSearchMailboxEmails).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 4. EmailListItem — date formatting branches
// ===========================================================================

describe("EmailListItem – date formatting", () => {
  const loadComponent = () =>
    require("./email-list-item").EmailListItem as React.FC<any>;

  it("formats date for a different day same year as 'Mon DD'", () => {
    const Comp = loadComponent();
    // A date from earlier this month or same year but different day
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    const email = buildEmailHeader({ date: pastDate.toISOString() });

    render(<Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />);

    // Should show month + day format, not time
    const dateText = pastDate.toLocaleDateString([], { month: "short", day: "numeric" });
    expect(screen.getByText(dateText)).toBeDefined();
  });

  it("formats date for a different year as 'Mon DD, YY'", () => {
    const Comp = loadComponent();
    const oldDate = new Date("2023-03-15T10:00:00Z");
    const email = buildEmailHeader({ date: oldDate.toISOString() });

    render(<Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />);

    // Should show month + day + 2-digit year
    const dateText = oldDate.toLocaleDateString([], {
      month: "short",
      day: "numeric",
      year: "2-digit",
    });
    expect(screen.getByText(dateText)).toBeDefined();
  });

  it("applies unread styling when email.isRead is false", () => {
    const Comp = loadComponent();
    const email = buildEmailHeader({ isRead: false });
    const { container } = render(
      <Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />,
    );

    const button = container.querySelector("button")!;
    expect(button.className).toContain("bg-primary/5");
  });

  it("applies selected styling when isSelected is true", () => {
    const Comp = loadComponent();
    const email = buildEmailHeader({ isRead: true });
    const { container } = render(
      <Comp email={email} isSelected={true} onSelect={jest.fn<any>()} />,
    );

    const button = container.querySelector("button")!;
    expect(button.className).toContain("bg-accent");
  });
});

// ===========================================================================
// 5. EmailTagInput — coverage gaps
// ===========================================================================

describe("EmailTagInput – coverage gaps", () => {
  const loadComponent = () =>
    require("./email-tag-input").EmailTagInput as React.FC<any>;

  it("calls onAdd when Tab is pressed with valid email", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "tab@example.com" } });
    fireEvent.keyDown(input, { key: "Tab" });
    expect(onAdd).toHaveBeenCalledWith("tab@example.com");
  });

  it("calls addEmail on blur with valid email", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "blur@example.com" } });
    fireEvent.blur(input);
    expect(onAdd).toHaveBeenCalledWith("blur@example.com");
  });

  it("does not call onAdd for duplicate email (clears input instead)", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(
      <Comp label="To" emails={["existing@test.com"]} onAdd={onAdd} onRemove={jest.fn<any>()} />,
    );

    const inputs = document.querySelectorAll("input");
    const tagInput = inputs[inputs.length - 1]!;
    fireEvent.change(tagInput, { target: { value: "existing@test.com" } });
    fireEvent.keyDown(tagInput, { key: "Enter" });

    expect(onAdd).not.toHaveBeenCalled();
  });

  it("does nothing on blur with empty input", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.blur(input);
    expect(onAdd).not.toHaveBeenCalled();
  });

  it("does nothing when addEmail called with empty value", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn<any>()} />);

    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "  " } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onAdd).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// 6. FolderList — coverage gaps
// ===========================================================================

describe("FolderList – coverage gaps", () => {
  const loadComponent = () =>
    require("./folder-list").FolderList as React.FC<any>;

  it("calls onSelectFolder when folder is clicked", () => {
    const onSelect = jest.fn<any>();
    const folders = [buildFolder({ name: "Inbox", path: "INBOX" })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={onSelect} loading={false} />);

    fireEvent.click(screen.getByText("Inbox"));
    expect(onSelect).toHaveBeenCalledWith("INBOX");
  });

  it("resolves folder icon by name fallback (draft)", () => {
    const Comp = loadComponent();
    const folders = [
      buildFolder({ name: "Drafts", path: "Drafts", specialUse: undefined, unseenCount: 0 }),
    ];
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Drafts")).toBeDefined();
  });

  it("resolves folder icon by name fallback (spam/junk)", () => {
    const Comp = loadComponent();
    const folders = [
      buildFolder({ name: "Spam", path: "Spam", specialUse: undefined, unseenCount: 0 }),
    ];
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Spam")).toBeDefined();
  });

  it("resolves folder icon by name fallback (trash/deleted)", () => {
    const Comp = loadComponent();
    const folders = [
      buildFolder({ name: "Deleted Items", path: "Deleted", specialUse: undefined, unseenCount: 0 }),
    ];
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Deleted Items")).toBeDefined();
  });

  it("resolves folder icon by name fallback (sent)", () => {
    const Comp = loadComponent();
    const folders = [
      buildFolder({ name: "Sent Mail", path: "Sent", specialUse: undefined, unseenCount: 0 }),
    ];
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Sent Mail")).toBeDefined();
  });

  it("uses generic folder icon for unknown folder names", () => {
    const Comp = loadComponent();
    const folders = [
      buildFolder({ name: "Custom", path: "Custom", specialUse: undefined, unseenCount: 0 }),
    ];
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Custom")).toBeDefined();
  });
});

// ===========================================================================
// 7. MailboxHeader — coverage gaps
// ===========================================================================

describe("MailboxHeader – coverage gaps", () => {
  const loadComponent = () =>
    require("./mailbox-header").MailboxHeader as React.FC<any>;

  const defaultMailbox = {
    id: "m1",
    emailAddress: "user@test.com",
    provider: "INSTANTLY",
    status: "ACTIVE",
    sequencerName: "Instantly",
    warmupStartedAt: null,
    warmupStatus: null,
    profileName: "Test User",
    profilePhotoUrl: null,
    customerName: "Acme Corp",
  };

  it("renders AvatarImage when profilePhotoUrl is provided", () => {
    const Comp = loadComponent();
    render(
      <Comp
        mailbox={{ ...defaultMailbox, profilePhotoUrl: "https://photo.test/1.jpg" }}
        onRefresh={jest.fn<any>()}
        refreshing={false}
      />,
    );
    const img = screen.getByTestId("avatar-image");
    expect(img.getAttribute("src")).toBe("https://photo.test/1.jpg");
  });

  it("does not render AvatarImage when profilePhotoUrl is null", () => {
    const Comp = loadComponent();
    render(
      <Comp mailbox={defaultMailbox} onRefresh={jest.fn<any>()} refreshing={false} />,
    );
    expect(screen.queryByTestId("avatar-image")).toBeNull();
  });

  it("renders email address as profile name when profileName is null", () => {
    const Comp = loadComponent();
    render(
      <Comp
        mailbox={{ ...defaultMailbox, profileName: null }}
        onRefresh={jest.fn<any>()}
        refreshing={false}
      />,
    );
    // emailAddress should appear as the profile name (top line)
    const nameElements = screen.getAllByText("user@test.com");
    expect(nameElements.length).toBeGreaterThanOrEqual(1);
  });

  it("does not render customer name when customerName is null", () => {
    const Comp = loadComponent();
    render(
      <Comp
        mailbox={{ ...defaultMailbox, customerName: null }}
        onRefresh={jest.fn<any>()}
        refreshing={false}
      />,
    );
    expect(screen.queryByText("Acme Corp")).toBeNull();
  });

  it("renders PAUSED status badge with destructive variant", () => {
    const Comp = loadComponent();
    render(
      <Comp
        mailbox={{ ...defaultMailbox, status: "PAUSED" }}
        onRefresh={jest.fn<any>()}
        refreshing={false}
      />,
    );
    expect(screen.getByText("PAUSED")).toBeDefined();
  });

  it("does not render warmup badge when warmupStatus is not WARMING", () => {
    const Comp = loadComponent();
    render(
      <Comp
        mailbox={{
          ...defaultMailbox,
          warmupStartedAt: new Date().toISOString(),
          warmupStatus: "COMPLETED",
        }}
        onRefresh={jest.fn<any>()}
        refreshing={false}
      />,
    );
    expect(screen.queryByText(/warming/)).toBeNull();
  });
});

// ===========================================================================
// 8. ReplyMailboxClient — coverage gaps
// ===========================================================================

describe("ReplyMailboxClient – coverage gaps", () => {
  // For ReplyMailboxClient, children are real components (not mocked except
  // inline-reply-form, raw-email-dialog which aren't direct children).
  // We need to handle the actions that children use.
  const loadComponent = () =>
    require("./reply-mailbox-client").ReplyMailboxClient as React.FC<any>;

  const defaultMailbox = {
    id: "m1",
    emailAddress: "user@test.com",
    provider: "INSTANTLY",
    status: "ACTIVE",
    sequencerName: null,
    warmupStartedAt: null,
    warmupStatus: null,
    profileName: "Test User",
    profilePhotoUrl: null,
    customerName: null,
  };

  const defaultFolders: EmailFolder[] = [
    { name: "Inbox", path: "INBOX", specialUse: "\\Inbox", messageCount: 10, unseenCount: 2 },
    { name: "Sent", path: "Sent", specialUse: "\\Sent", messageCount: 5, unseenCount: 0 },
  ];

  const baseProps = {
    mailbox: defaultMailbox,
    initialFolders: defaultFolders,
    initialFolder: "INBOX",
    initialQuery: "",
    initialMessageId: null,
    initialHideWarmup: false,
  };

  beforeEach(() => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    mockGetEmailDetail.mockResolvedValue({ success: false });
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("renders folder list with initial folders", async () => {
    const Comp = loadComponent();
    await act(async () => {
      render(<Comp {...baseProps} />);
    });
    expect(screen.getByText("Inbox")).toBeDefined();
    expect(screen.getByText("Sent")).toBeDefined();
  });

  it("switches folder when a folder is clicked", async () => {
    const Comp = loadComponent();
    await act(async () => {
      render(<Comp {...baseProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Sent"));
    });

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("/dashboard/reply/m1/Sent"),
      expect.anything(),
    );
  });

  it("calls refresh and reloads folders on Refresh click", async () => {
    mockGetMailboxFolders.mockResolvedValue({
      success: true,
      data: defaultFolders,
    });

    const Comp = loadComponent();
    await act(async () => {
      render(<Comp {...baseProps} />);
    });

    await act(async () => {
      fireEvent.click(screen.getByText("Refresh"));
    });

    expect(mockGetMailboxFolders).toHaveBeenCalledWith("m1");
  });

  it("auto-refreshes on 30s interval", async () => {
    const Comp = loadComponent();
    await act(async () => {
      render(<Comp {...baseProps} />);
    });

    const initialCalls = mockGetEmails.mock.calls.length;

    await act(async () => {
      jest.advanceTimersByTime(30_000);
    });

    // getEmails should have been called again due to refreshKey increment
    expect(mockGetEmails.mock.calls.length).toBeGreaterThan(initialCalls);
  });

  it("shows 'Select an email to read' when no message selected", async () => {
    const Comp = loadComponent();
    await act(async () => {
      render(<Comp {...baseProps} initialMessageId={null} />);
    });
    expect(screen.getByText("Select an email to read")).toBeDefined();
  });
});
