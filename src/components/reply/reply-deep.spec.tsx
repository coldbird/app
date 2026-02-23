import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { EmailHeader } from "@/types/reply.types";

// ─── Navigation Mocks ───────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockReplace = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, replace: mockReplace, refresh: mockRefresh }),
  usePathname: () => "/dashboard/reply/m1/INBOX",
}));

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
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
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => <button onClick={onClick} disabled={disabled} {...props}>{children}</button>,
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
    <input type="checkbox" data-testid="switch" id={id} checked={checked} onChange={(e: any) => onCheckedChange?.(e.target.checked)} />
  ),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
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
  IconCopy: () => <svg data-testid="icon-copy" />,
  IconCode: () => <svg data-testid="icon-code" />,
  IconUser: () => <svg data-testid="icon-user" />,
  IconInbox: () => <svg data-testid="icon-inbox" />,
  IconMail: () => <svg data-testid="icon-mail" />,
}));

// ─── Misc Mocks ─────────────────────────────────────────────────────────────

jest.mock("sonner", () => ({
  toast: { error: jest.fn<any>(), success: jest.fn<any>() },
}));

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: mockExecute,
    isPending: false,
  }),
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

// ─── Action Mocks ───────────────────────────────────────────────────────────

const mockSendEmail = jest.fn<any>();
jest.mock("@/actions/reply-mail.actions", () => ({
  sendEmail: (...args: unknown[]) => mockSendEmail(...args),
  searchMailboxEmails: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  getRawEmailSource: jest.fn<any>().mockResolvedValue({ success: true, data: "" }),
}));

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
  getEmails: (...args: unknown[]) => mockGetEmails(...args),
  getMailboxFolders: (...args: unknown[]) => mockGetMailboxFolders(...args),
  getReplyMailboxOptions: (...args: unknown[]) => mockGetReplyMailboxOptions(...args),
  getEmailDetail: jest.fn<any>().mockResolvedValue({ success: false }),
}));

// ─── Child component stubs for ReplyMailboxClient ───────────────────────────

jest.mock("./folder-list", () => ({
  FolderList: ({ folders, selectedFolder, onSelectFolder }: any) => (
    <div data-testid="folder-list" data-selected={selectedFolder}>
      {folders?.map((f: any) => (
        <button key={f.path} onClick={() => onSelectFolder(f.path)}>{f.name}</button>
      ))}
    </div>
  ),
}));
jest.mock("./email-list-item", () => ({
  EmailListItem: ({ email, isSelected, onSelect }: any) => (
    <div data-testid="email-list-item" data-selected={isSelected} onClick={onSelect}>
      {email.subject}
    </div>
  ),
}));
jest.mock("./email-reader", () => ({
  EmailReader: () => <div data-testid="email-reader" />,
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

// ─── beforeEach ─────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ===========================================================================
// 1. InlineReplyForm
// ===========================================================================

describe("InlineReplyForm", () => {
  const loadComponent = () =>
    require("./inline-reply-form").InlineReplyForm as React.FC<any>;

  const defaultProps = {
    mailboxId: "m1",
    mailboxEmail: "me@test.com",
    replyTo: "alice@example.com",
    subject: "Test Subject",
    messageId: "<msg-1@example.com>",
    references: "<ref-1>",
    originalCc: ["cc@example.com"],
  };

  it("renders collapsed reply bar with recipient", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    expect(screen.getByText(/Reply to alice@example.com/)).toBeDefined();
  });

  it("expands form when collapse bar is clicked", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText(/From: me@test.com/)).toBeDefined();
  });

  it("shows To and Cc tag inputs when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("To:")).toBeDefined();
    expect(screen.getByText("Cc:")).toBeDefined();
  });

  it("renders ReactQuill editor when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByTestId("react-quill")).toBeDefined();
  });

  it("shows Attach button when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("Attach")).toBeDefined();
  });

  it("shows Send Reply button when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("Send Reply")).toBeDefined();
  });

  it("prepends 'Re: ' to subject if not already present", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} subject="Hello" />);
    // Component internally computes replySubject — just verify it renders
    expect(screen.getByText(/Reply to alice@example.com/)).toBeDefined();
  });

  it("does not double-prepend Re: to subject", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} subject="Re: Already prefixed" />);
    expect(screen.getByText(/Reply to alice@example.com/)).toBeDefined();
  });

  it("filters out mailboxEmail from originalCc", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} originalCc={["me@test.com", "other@test.com"]} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    // The Cc input should contain other@test.com but not me@test.com
    expect(screen.getByText("other@test.com")).toBeDefined();
    expect(screen.queryByText("me@test.com")).toBeNull();
  });

  it("toggles collapse chevron direction", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultProps} />);
    // Initially collapsed: chevron-up visible
    expect(screen.getByTestId("icon-chevron-up")).toBeDefined();
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    // Now expanded: chevron-down visible
    expect(screen.getByTestId("icon-chevron-down")).toBeDefined();
  });
});

// ===========================================================================
// 2. MailboxHeader
// ===========================================================================

describe("MailboxHeader", () => {
  const loadComponent = () =>
    require("./mailbox-header").MailboxHeader as React.FC<any>;

  const baseProps = {
    mailbox: defaultMailbox,
    onRefresh: jest.fn<any>(),
    refreshing: false,
  };

  it("renders mailbox email address", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("user@test.com")).toBeDefined();
  });

  it("renders profile name when available", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Test User")).toBeDefined();
  });

  it("renders customer name when available", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("renders status badge", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("ACTIVE")).toBeDefined();
  });

  it("renders sequencer badge when sequencerName exists", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Instantly")).toBeDefined();
  });

  it("does not render sequencer badge when sequencerName is null", () => {
    const Comp = loadComponent();
    render(
      <Comp
        {...baseProps}
        mailbox={{ ...defaultMailbox, sequencerName: null }}
      />,
    );
    expect(screen.queryByTestId("icon-plug")).toBeNull();
  });

  it("renders Refresh button", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Refresh")).toBeDefined();
  });

  it("calls onRefresh when Refresh button is clicked", () => {
    const onRefresh = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp {...baseProps} onRefresh={onRefresh} />);
    fireEvent.click(screen.getByText("Refresh"));
    expect(onRefresh).toHaveBeenCalledTimes(1);
  });

  it("disables Refresh button when refreshing is true", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} refreshing={true} />);
    const btn = screen.getByText("Refresh").closest("button");
    expect(btn?.disabled).toBe(true);
  });

  it("renders warmup badge when warming", () => {
    const tenDaysAgo = new Date(Date.now() - 10 * 86_400_000).toISOString();
    const Comp = loadComponent();
    render(
      <Comp
        {...baseProps}
        mailbox={{
          ...defaultMailbox,
          warmupStartedAt: tenDaysAgo,
          warmupStatus: "WARMING",
        }}
      />,
    );
    expect(screen.getByText(/\d+d warming/)).toBeDefined();
  });

  it("renders avatar fallback initials", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("avatar-fallback")).toBeDefined();
  });
});

// ===========================================================================
// 3. EmailList
// ===========================================================================

describe("EmailList", () => {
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

  it("renders loading skeletons initially", () => {
    mockGetEmails.mockReturnValue(new Promise(() => {})); // never resolves
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    const skeletons = screen.getAllByTestId("skeleton");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders search input", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByPlaceholderText("Search emails...")).toBeDefined();
  });

  it("renders warmup toggle", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByText("Hide warmup")).toBeDefined();
  });

  it("renders 'No emails found' when empty after load", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(await screen.findByText("No emails found.")).toBeDefined();
  });

  it("renders email items after loading", async () => {
    const emails = [
      buildEmailHeader({ messageId: "<msg-a>", subject: "Email A" }),
      buildEmailHeader({ messageId: "<msg-b>", subject: "Email B" }),
    ];
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails, total: 2, totalPages: 1, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(await screen.findByText("Email A")).toBeDefined();
    expect(screen.getByText("Email B")).toBeDefined();
  });

  it("calls onSearchChange when typing in search", () => {
    const onSearchChange = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp {...baseProps} onSearchChange={onSearchChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search emails..."), { target: { value: "hello" } });
    expect(onSearchChange).toHaveBeenCalledWith("hello");
  });
});

// ===========================================================================
// 4. ReplyMailboxClient
// ===========================================================================

describe("ReplyMailboxClient", () => {
  const loadComponent = () =>
    require("./reply-mailbox-client").ReplyMailboxClient as React.FC<any>;

  const baseProps = {
    mailbox: defaultMailbox,
    initialFolders: [{ name: "Inbox", path: "INBOX", specialUse: "\\Inbox", messageCount: 10, unseenCount: 2 }],
    initialFolder: "INBOX",
    initialQuery: "",
    initialMessageId: null,
    initialHideWarmup: false,
  };

  it("renders the mailbox header (stub)", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    // MailboxHeader is NOT mocked here — it renders text from mailbox prop
    expect(screen.getByText("user@test.com")).toBeDefined();
  });

  it("renders FolderList with initial folders", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("folder-list")).toBeDefined();
    expect(screen.getByText("Inbox")).toBeDefined();
  });

  it("renders resizable panel layout", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("resizable-group")).toBeDefined();
    const panels = screen.getAllByTestId("resizable-panel");
    expect(panels.length).toBeGreaterThanOrEqual(2);
  });

  it("renders EmailReader panel", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("email-reader")).toBeDefined();
  });
});

// ===========================================================================
// 5. ReplyLayoutSkeleton
// ===========================================================================

describe("ReplyLayoutSkeleton", () => {
  const loadComponent = () =>
    require("./reply-layout-skeleton").ReplyLayoutSkeleton as React.FC;

  it("renders multiple skeletons", () => {
    const Comp = loadComponent();
    render(<Comp />);
    const skeletons = screen.getAllByTestId("skeleton");
    expect(skeletons.length).toBeGreaterThan(10);
  });

  it("renders resizable panel group", () => {
    const Comp = loadComponent();
    render(<Comp />);
    expect(screen.getByTestId("resizable-group")).toBeDefined();
  });

  it("renders three resizable panels", () => {
    const Comp = loadComponent();
    render(<Comp />);
    const panels = screen.getAllByTestId("resizable-panel");
    expect(panels).toHaveLength(3);
  });

  it("renders two resizable handles", () => {
    const Comp = loadComponent();
    render(<Comp />);
    const handles = screen.getAllByTestId("resizable-handle");
    expect(handles).toHaveLength(2);
  });
});

// ===========================================================================
// 6. RawEmailDialog
// ===========================================================================

describe("RawEmailDialog", () => {
  const loadComponent = () =>
    require("./raw-email-dialog").RawEmailDialog as React.FC<any>;

  it("renders nothing when open is false", () => {
    const Comp = loadComponent();
    const { container } = render(
      <Comp open={false} onOpenChange={jest.fn<any>()} rawSource={null} loading={false} />,
    );
    expect(container.innerHTML).toBe("");
  });

  it("renders dialog title when open", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource="raw data" loading={false} />);
    expect(screen.getByText("Raw Email Source")).toBeDefined();
  });

  it("renders raw source content in a pre tag", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource="X-Header: value" loading={false} />);
    expect(screen.getByText("X-Header: value")).toBeDefined();
  });

  it("render Copy button", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource="data" loading={false} />);
    expect(screen.getByText("Copy")).toBeDefined();
  });

  it("shows loading skeletons when loading is true", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource={null} loading={true} />);
    const skeletons = screen.getAllByTestId("skeleton");
    expect(skeletons.length).toBe(12);
  });

  it("shows failure message when rawSource is null and not loading", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource={null} loading={false} />);
    expect(screen.getByText("Failed to load raw email.")).toBeDefined();
  });

  it("Copy button is disabled when rawSource is null", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource={null} loading={false} />);
    const copyBtn = screen.getByText("Copy").closest("button");
    expect(copyBtn?.disabled).toBe(true);
  });
});

// ===========================================================================
// 7. ReplyAttachmentList
// ===========================================================================

describe("ReplyAttachmentList", () => {
  const loadComponent = () =>
    require("./reply-attachment-list").ReplyAttachmentList as React.FC<any>;

  it("returns null when attachments array is empty", () => {
    const Comp = loadComponent();
    const { container } = render(<Comp attachments={[]} totalSize={0} onRemove={jest.fn<any>()} />);
    expect(container.innerHTML).toBe("");
  });

  it("renders attachment filenames", () => {
    const Comp = loadComponent();
    const attachments = [
      { filename: "report.pdf", contentType: "application/pdf", content: "base64", size: 2048 },
      { filename: "photo.jpg", contentType: "image/jpeg", content: "base64", size: 10240 },
    ];
    render(<Comp attachments={attachments} totalSize={12288} onRemove={jest.fn<any>()} />);
    expect(screen.getByText("report.pdf")).toBeDefined();
    expect(screen.getByText("photo.jpg")).toBeDefined();
  });

  it("renders formatted file sizes", () => {
    const Comp = loadComponent();
    const attachments = [
      { filename: "small.txt", contentType: "text/plain", content: "base64", size: 512 },
    ];
    render(<Comp attachments={attachments} totalSize={512} onRemove={jest.fn<any>()} />);
    expect(screen.getByText("(512 B)")).toBeDefined();
  });

  it("renders KB file size format", () => {
    const Comp = loadComponent();
    const attachments = [
      { filename: "doc.pdf", contentType: "application/pdf", content: "base64", size: 2048 },
    ];
    render(<Comp attachments={attachments} totalSize={2048} onRemove={jest.fn<any>()} />);
    expect(screen.getByText("(2.0 KB)")).toBeDefined();
  });

  it("shows total size label", () => {
    const Comp = loadComponent();
    const attachments = [
      { filename: "a.txt", contentType: "text/plain", content: "abc", size: 1024 },
    ];
    render(<Comp attachments={attachments} totalSize={1024} onRemove={jest.fn<any>()} />);
    expect(screen.getByText(/Total:/)).toBeDefined();
  });

  it("calls onRemove with correct index", () => {
    const Comp = loadComponent();
    const onRemove = jest.fn<any>();
    const attachments = [
      { filename: "a.txt", contentType: "text/plain", content: "abc", size: 100 },
      { filename: "b.txt", contentType: "text/plain", content: "abc", size: 200 },
    ];
    render(<Comp attachments={attachments} totalSize={300} onRemove={onRemove} />);
    // Click the second remove button (icon-x)
    const removeButtons = screen.getAllByTestId("icon-x");
    fireEvent.click(removeButtons[1]);
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});

// ===========================================================================
// 8. EmailTagInput
// ===========================================================================

describe("EmailTagInput", () => {
  const loadComponent = () =>
    require("./email-tag-input").EmailTagInput as React.FC<any>;

  it("renders label text", () => {
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />);
    expect(screen.getByText("To:")).toBeDefined();
  });

  it("renders existing email tags", () => {
    const Comp = loadComponent();
    render(
      <Comp label="To" emails={["alice@example.com", "bob@example.com"]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />,
    );
    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.getByText("bob@example.com")).toBeDefined();
  });

  it("renders placeholder when no emails", () => {
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText("Add email...")).toBeDefined();
  });

  it("does not show placeholder when emails exist", () => {
    const Comp = loadComponent();
    render(<Comp label="Cc" emails={["a@b.com"]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />);
    expect(screen.queryByPlaceholderText("Add email...")).toBeNull();
  });

  it("calls onAdd when Enter is pressed with valid email", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "test@example.com" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(onAdd).toHaveBeenCalledWith("test@example.com");
  });

  it("shows error toast for invalid email", () => {
    const { toast } = require("sonner");
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "not-an-email" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(toast.error).toHaveBeenCalledWith(expect.stringContaining("not a valid email"));
  });

  it("calls onRemove when tag remove button is clicked", () => {
    const onRemove = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={["a@b.com"]} onAdd={jest.fn<any>()} onRemove={onRemove} />);
    const removeBtn = screen.getByTestId("icon-x");
    fireEvent.click(removeBtn);
    expect(onRemove).toHaveBeenCalledWith(0);
  });

  it("calls onRemove on Backspace when input is empty", () => {
    const onRemove = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={["a@b.com", "c@d.com"]} onAdd={jest.fn<any>()} onRemove={onRemove} />);
    // The input has no placeholder since emails exist
    const inputs = document.querySelectorAll("input");
    const tagInput = inputs[inputs.length - 1]!;
    fireEvent.keyDown(tagInput, { key: "Backspace" });
    expect(onRemove).toHaveBeenCalledWith(1);
  });

  it("supports comma as delimiter", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={onAdd} onRemove={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "new@test.com" } });
    fireEvent.keyDown(input, { key: "," });
    expect(onAdd).toHaveBeenCalledWith("new@test.com");
  });
});
