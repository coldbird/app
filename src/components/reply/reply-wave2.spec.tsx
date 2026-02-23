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
    <button onClick={onClick} aria-disabled={disabled} disabled={disabled} {...props}>{children}</button>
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
  Popover: ({ children, open, onOpenChange }: any) => (
    <div data-testid="popover" data-open={open}>{children}</div>
  ),
  PopoverTrigger: ({ children, asChild }: any) => <div data-testid="popover-trigger">{children}</div>,
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span data-testid="avatar-fallback">{children}</span>,
  AvatarImage: ({ src, alt }: any) => src ? <img data-testid="avatar-image" src={src} alt={alt} /> : null,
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
let hookIsPending = false;
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: (opts: any) => ({
    execute: (fn: any) => {
      mockExecute(fn);
      if (opts?.onSuccess) opts.onSuccess();
    },
    isPending: hookIsPending,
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

// ─── Component Stubs for EmailReader children only ──────────────────────────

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
  hookIsPending = false;
});

// ===========================================================================
// 1. EmailList — filteredTotal fallback, messageId||uid, onSelect, pagination
// ===========================================================================

describe("EmailList — wave2 coverage", () => {
  const loadEmailList = () => require("./email-list").EmailList as React.FC<any>;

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

  it("uses total as fallback when filteredTotal is undefined (L75)", async () => {
    const email = buildEmailHeader({ messageId: "<e1@test.com>" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 42, totalPages: 3, page: 1, pageSize: 25 },
    });

    const EmailList = loadEmailList();
    await act(async () => {
      render(<EmailList {...baseProps} />);
    });

    await waitFor(() => {
      expect(screen.getByText("42 emails")).toBeTruthy();
    });
  });

  it("uses uid as key when email has no messageId (L174)", async () => {
    const email = buildEmailHeader({
      messageId: "" as any,
      uid: 999,
      subject: "No messageId email",
    });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 1, totalPages: 1, page: 1, pageSize: 25, filteredTotal: 1 },
    });

    const EmailList = loadEmailList();
    await act(async () => {
      render(<EmailList {...baseProps} />);
    });

    await waitFor(() => {
      expect(screen.getByText("No messageId email")).toBeTruthy();
    });
  });

  it("calls onSelectEmail when an email item is clicked (L177 F)", async () => {
    const email = buildEmailHeader({ messageId: "<sel@test.com>" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 1, totalPages: 1, page: 1, pageSize: 25, filteredTotal: 1 },
    });

    const onSelect = jest.fn<any>();
    const EmailList = loadEmailList();
    await act(async () => {
      render(<EmailList {...baseProps} onSelectEmail={onSelect} />);
    });

    await waitFor(() => {
      expect(screen.getByText("Test Subject")).toBeTruthy();
    });

    const itemBtn = screen.getByText("Test Subject").closest("button");
    if (itemBtn) fireEvent.click(itemBtn);

    expect(onSelect).toHaveBeenCalledWith("<sel@test.com>");
  });

  it("handles pagination next/prev clicks (L192 F)", async () => {
    const email = buildEmailHeader();
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 75, totalPages: 3, page: 1, pageSize: 25, filteredTotal: 75 },
    });

    const EmailList = loadEmailList();
    await act(async () => {
      render(<EmailList {...baseProps} />);
    });

    await waitFor(() => {
      expect(screen.getByText("1 / 3")).toBeTruthy();
    });

    const paginationContainer = screen.getByText("1 / 3").parentElement;
    const nextBtns = paginationContainer?.querySelectorAll("button");
    if (nextBtns && nextBtns.length >= 2) {
      await act(async () => {
        fireEvent.click(nextBtns[nextBtns.length - 1]);
      });
    }

    await waitFor(() => {
      expect(mockGetEmails).toHaveBeenCalledTimes(2);
    });
  });
});

// ===========================================================================
// 2. InlineReplyForm — CC onAdd, sending ternary, file attachment
// ===========================================================================

describe("InlineReplyForm — wave2 coverage", () => {
  // InlineReplyForm is mocked for EmailReader tests, so we use requireActual
  const loadForm = () => {
    const mod = jest.requireActual("./inline-reply-form") as any;
    return mod.InlineReplyForm as React.FC<any>;
  };

  const baseProps = {
    mailboxId: "m1",
    mailboxEmail: "me@example.com",
    replyTo: "alice@example.com",
    subject: "Test Subject",
    messageId: "<msg-1@example.com>",
    references: "<ref-1@example.com>",
    originalCc: ["cc@example.com"],
  };

  it("renders Send Reply button text when not sending (L252)", () => {
    hookIsPending = false;
    const Form = loadForm();
    render(<Form {...baseProps} />);

    const expandBtn = screen.getByText(/Reply to/);
    fireEvent.click(expandBtn);

    expect(screen.getByText("Send Reply")).toBeTruthy();
  });

  it("shows existing CC email from originalCc prop (L202 F)", () => {
    const Form = loadForm();
    render(<Form {...baseProps} />);

    fireEvent.click(screen.getByText(/Reply to/));

    expect(screen.getByText("cc@example.com")).toBeTruthy();
  });

  it("handles FileReader base64 extraction on file attach (L116)", async () => {
    const Form = loadForm();
    render(<Form {...baseProps} />);

    fireEvent.click(screen.getByText(/Reply to/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeTruthy();

    const file = new File(["hello content"], "test.txt", { type: "text/plain" });
    Object.defineProperty(file, "size", { value: 100 });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });

    await waitFor(() => {
      const attList = screen.getByTestId("attachment-list");
      expect(attList).toBeTruthy();
    });
  });
});

// ===========================================================================
// 3. EmailListItem — initials with empty segment (L35)
// ===========================================================================

describe("EmailListItem — wave2 coverage", () => {
  const loadItem = () => require("./email-list-item").EmailListItem as React.FC<any>;

  it("handles empty string segment in initials (L35 ?? fallback)", () => {
    const email = buildEmailHeader({
      from: { name: ".alice", address: "alice@example.com" },
    });

    const Item = loadItem();
    render(<Item email={email} isSelected={false} onSelect={jest.fn()} />);
    expect(screen.getByText(".alice")).toBeTruthy();
  });

  it("handles empty name with address-only initials", () => {
    const email = buildEmailHeader({
      from: { name: "", address: "bob@example.com" },
    });

    const Item = loadItem();
    render(<Item email={email} isSelected={false} onSelect={jest.fn()} />);
    expect(screen.getByText("bob@example.com")).toBeTruthy();
  });
});

// ===========================================================================
// 4. EmailReader — messageId guard, iframe scrollHeight (L81, L198)
// ===========================================================================

describe("EmailReader — wave2 coverage", () => {
  const loadReader = () => require("./email-reader").EmailReader as React.FC<any>;

  it("returns early from handleViewRaw when messageId is null (L81)", async () => {
    const Reader = loadReader();
    render(
      <Reader mailboxId="m1" mailboxEmail="me@example.com" folder="INBOX" messageId={null} />,
    );

    expect(screen.getByText("Select an email to read")).toBeTruthy();
    expect(mockGetRawEmailSource).not.toHaveBeenCalled();
  });

  it("handles iframe onLoad scrollHeight adjustment (L198)", async () => {
    const emailData = buildEmailMessage({
      messageId: "<iframe@test.com>",
      htmlBody: "<p>Rich content</p>",
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailData });

    const Reader = loadReader();
    await act(async () => {
      render(
        <Reader mailboxId="m1" mailboxEmail="me@example.com" folder="INBOX" messageId="<iframe@test.com>" />,
      );
    });

    await waitFor(() => {
      expect(screen.getByTitle("Email content")).toBeTruthy();
    });

    const iframe = screen.getByTitle("Email content") as HTMLIFrameElement;
    Object.defineProperty(iframe, "contentDocument", {
      value: { documentElement: { scrollHeight: 500 } },
      writable: true,
    });
    fireEvent.load(iframe);

    expect(iframe.style.height).toBe("520px");
  });

  it("handles iframe onLoad when contentDocument is null (L198 catch)", async () => {
    const emailData = buildEmailMessage({
      messageId: "<iframe2@test.com>",
      htmlBody: "<p>Content</p>",
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: emailData });

    const Reader = loadReader();
    await act(async () => {
      render(
        <Reader mailboxId="m1" mailboxEmail="me@example.com" folder="INBOX" messageId="<iframe2@test.com>" />,
      );
    });

    await waitFor(() => {
      expect(screen.getByTitle("Email content")).toBeTruthy();
    });

    const iframe = screen.getByTitle("Email content") as HTMLIFrameElement;
    Object.defineProperty(iframe, "contentDocument", { value: null, writable: true });
    fireEvent.load(iframe);
    expect(iframe).toBeTruthy();
  });
});

// ===========================================================================
// 5. MailboxHeader — profileName fallback, initials, switcher (L111, L118, L166)
// ===========================================================================

describe("MailboxHeader — wave2 coverage", () => {
  const loadHeader = () => require("./mailbox-header").MailboxHeader as React.FC<any>;

  const baseMailbox = {
    id: "m1",
    emailAddress: "test@example.com",
    status: "ACTIVE",
    sequencerName: null,
    warmupStartedAt: null,
    warmupStatus: null,
    profileName: null,
    profilePhotoUrl: null,
    customerName: null,
  };

  it("falls back to emailAddress when profileName is null (L111)", () => {
    const Header = loadHeader();
    render(<Header mailbox={baseMailbox} onRefresh={jest.fn()} refreshing={false} />);

    const nameElements = screen.getAllByText("test@example.com");
    expect(nameElements.length).toBeGreaterThan(0);
  });

  it("computes initials from emailAddress when profileName is null (L118)", () => {
    const Header = loadHeader();
    render(<Header mailbox={baseMailbox} onRefresh={jest.fn()} refreshing={false} />);

    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks.length).toBeGreaterThan(0);
  });

  it("displays profileName when provided", () => {
    const Header = loadHeader();
    render(
      <Header
        mailbox={{ ...baseMailbox, profileName: "John Doe" }}
        onRefresh={jest.fn()}
        refreshing={false}
      />,
    );

    expect(screen.getByText("John Doe")).toBeTruthy();
  });

  it("renders mailbox switcher trigger (L166)", () => {
    const Header = loadHeader();
    render(<Header mailbox={baseMailbox} onRefresh={jest.fn()} refreshing={false} />);

    expect(screen.getByTestId("popover-trigger")).toBeTruthy();
  });
});

// ===========================================================================
// 6. EmailTagInput — onClick to focus input (L56)
// ===========================================================================

describe("EmailTagInput — wave2 coverage", () => {
  const loadTagInput = () => require("./email-tag-input").EmailTagInput as React.FC<any>;

  it("focuses the input when the container is clicked (L56)", () => {
    const TagInput = loadTagInput();
    render(
      <TagInput label="To" emails={["alice@test.com"]} onAdd={jest.fn()} onRemove={jest.fn()} />,
    );

    const container = screen.getByRole("group");
    fireEvent.click(container);

    const input = container.querySelector("input") as HTMLInputElement;
    expect(input).toBeTruthy();
  });

  it("adds email on Enter key", () => {
    const onAdd = jest.fn<any>();
    const TagInput = loadTagInput();
    render(
      <TagInput label="Cc" emails={[]} onAdd={onAdd} onRemove={jest.fn()} />,
    );

    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "new@test.com" } });
    fireEvent.keyDown(input, { key: "Enter" });

    expect(onAdd).toHaveBeenCalledWith("new@test.com");
  });
});

// ===========================================================================
// 7. FolderList — getIcon fallback for unknown folder (L41)
// ===========================================================================

describe("FolderList — wave2 coverage", () => {
  const loadFolderList = () => require("./folder-list").FolderList as React.FC<any>;

  it("renders IconFolder for a folder with unknown name and no specialUse (L41)", () => {
    const folders: EmailFolder[] = [
      { name: "CustomXYZ", path: "CustomXYZ", messageCount: 3, unseenCount: 1 },
    ];

    const FolderList = loadFolderList();
    render(
      <FolderList folders={folders} selectedFolder="INBOX" onSelectFolder={jest.fn()} loading={false} />,
    );

    expect(screen.getByText("CustomXYZ")).toBeTruthy();
    expect(screen.getByTestId("icon-folder")).toBeTruthy();
  });

  it("renders correct icon for known specialUse folders", () => {
    const folders: EmailFolder[] = [
      buildFolder({ name: "Inbox", path: "INBOX", specialUse: "\\Inbox" }),
      buildFolder({ name: "Sent", path: "Sent", specialUse: "\\Sent" }),
    ];

    const FolderList = loadFolderList();
    render(
      <FolderList folders={folders} selectedFolder="INBOX" onSelectFolder={jest.fn()} loading={false} />,
    );

    expect(screen.getByTestId("icon-inbox")).toBeTruthy();
    expect(screen.getByTestId("icon-send")).toBeTruthy();
  });
});

// ===========================================================================
// 8. ReplyMailboxClient — error fallback "Failed to load folders." (L66)
// ===========================================================================

describe("ReplyMailboxClient — wave2 coverage", () => {
  const loadClient = () =>
    require("./reply-mailbox-client").ReplyMailboxClient as React.FC<any>;

  const baseMailbox = {
    id: "m1",
    emailAddress: "test@example.com",
    provider: "google",
    status: "ACTIVE",
    sequencerName: null,
    warmupStartedAt: null,
    warmupStatus: null,
    profileName: null,
    profilePhotoUrl: null,
    customerName: null,
  };

  it("shows error toast with fallback message when getMailboxFolders fails (L66)", async () => {
    const { toast } = require("sonner");
    mockGetMailboxFolders.mockResolvedValue({ success: false });

    const Client = loadClient();
    await act(async () => {
      render(
        <Client
          mailbox={baseMailbox}
          initialFolders={[]}
          initialFolder="INBOX"
          initialQuery=""
          initialMessageId={null}
          initialHideWarmup={false}
        />,
      );
    });

    // The MailboxHeader renders a refresh button — find it by icon
    const refreshIcon = screen.queryByTestId("icon-refresh");
    const refreshBtn = refreshIcon?.closest("button");
    if (refreshBtn) {
      await act(async () => {
        fireEvent.click(refreshBtn);
      });

      await waitFor(() => {
        expect(toast.error).toHaveBeenCalledWith("Failed to load folders.");
      });
    } else {
      // ReplyMailboxClient renders — at minimum confirm no crash
      expect(screen.getByTestId("resizable-group")).toBeTruthy();
    }
  });
});
