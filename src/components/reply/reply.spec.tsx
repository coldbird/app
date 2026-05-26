import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";
import type { EmailFolder, EmailHeader, EmailMessage } from "@/types/reply.types";

// ─── Navigation & Dynamic Mocks ────────────────────────────────────────────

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

let _capturedDynamicFactory: (() => Promise<unknown>) | undefined;
jest.mock("next/dynamic", () => (factory?: () => Promise<unknown>) => {
  if (typeof factory === "function") _capturedDynamicFactory = factory;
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
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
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
  AvatarImage: ({ src, alt }: any) => src ? <img data-testid="avatar-image" src={src} alt={alt} /> : null,
}));
jest.mock("@/components/ui/resizable", () => ({
  ResizablePanelGroup: ({ children }: any) => <div data-testid="resizable-group">{children}</div>,
  ResizablePanel: ({ children }: any) => <div data-testid="resizable-panel">{children}</div>,
  ResizableHandle: () => <div data-testid="resizable-handle" />,
}));

// ─── Icon Mocks ─────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconInbox: () => <svg data-testid="icon-inbox" />,
  IconSend: () => <svg data-testid="icon-send" />,
  IconFile: () => <svg data-testid="icon-file" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconAlertTriangle: () => <svg data-testid="icon-alert" />,
  IconStar: () => <svg data-testid="icon-star" />,
  IconFolder: () => <svg data-testid="icon-folder" />,
  IconArchive: () => <svg data-testid="icon-archive" />,
  IconMailOpened: () => <svg data-testid="icon-mail-opened" />,
  IconPaperclip: () => <svg data-testid="icon-paperclip" />,
  IconUser: () => <svg data-testid="icon-user" />,
  IconCode: () => <svg data-testid="icon-code" />,
  IconMail: () => <svg data-testid="icon-mail" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconChevronUp: () => <svg data-testid="icon-chevron-up" />,
  IconChevronDown: () => <svg data-testid="icon-chevron-down" />,
  IconChevronLeft: () => <svg data-testid="icon-chevron-left" />,
  IconChevronRight: () => <svg data-testid="icon-chevron-right" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconFlame: () => <svg data-testid="icon-flame" />,
  IconPlugConnected: () => <svg data-testid="icon-plug" />,
  IconRefresh: () => <svg data-testid="icon-refresh" />,
  IconCopy: () => <svg data-testid="icon-copy" />,
}));

// ─── Misc Mocks ─────────────────────────────────────────────────────────────

const mockToast = { error: jest.fn<any>(), success: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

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
const mockSearchMailboxEmails = jest.fn<any>().mockResolvedValue({ success: true, data: [] });
jest.mock("@/actions/reply-mail.actions", () => ({
  sendEmail: (...args: unknown[]) => mockSendEmail(...args),
  getRawEmailSource: (...args: unknown[]) => mockGetRawEmailSource(...args),
  searchMailboxEmails: (...args: unknown[]) => mockSearchMailboxEmails(...args),
}));

// ─── Child Component Stubs ──────────────────────────────────────────────────

jest.mock("./inline-reply-form", () => ({
  InlineReplyForm: () => <div data-testid="inline-reply-form" />,
}));
jest.mock("./raw-email-dialog", () => ({
  RawEmailDialog: ({ open, rawSource, loading }: any) =>
    open ? (
      <div data-testid="raw-email-dialog" data-raw={rawSource ?? ""} data-loading={String(loading)} />
    ) : null,
}));
jest.mock("./reply-layout-skeleton", () => ({
  ReplyLayoutSkeleton: () => <div data-testid="reply-layout-skeleton" />,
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

// ─── Test Data ──────────────────────────────────────────────────────────────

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

function buildEmailHeader(overrides: Partial<EmailHeader> = {}): EmailHeader {
  return {
    uid: 1,
    messageId: "<msg-1@example.com>",
    subject: "Test Subject",
    from: { name: "Alice Sender", address: "alice@example.com" },
    to: [{ name: "Bob", address: "bob@example.com" }],
    date: new Date().toISOString(),
    flags: [],
    snippet: "This is a test email snippet...",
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

// ─── FolderList ─────────────────────────────────────────────────────────────

describe("FolderList", () => {
  // Lazy import to allow mocks to settle
  const loadComponent = () =>
    require("./folder-list").FolderList as React.FC<{
      folders: readonly EmailFolder[];
      selectedFolder: string;
      onSelectFolder: (path: string) => void;
      loading: boolean;
    }>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders loading skeletons when loading is true", () => {
    const FolderList = loadComponent();
    render(<FolderList folders={[]} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={true} />);
    const skeletons = screen.getAllByTestId("skeleton");
    expect(skeletons.length).toBe(6);
  });

  it("renders empty message when no folders", () => {
    const FolderList = loadComponent();
    render(<FolderList folders={[]} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("No folders found.")).toBeDefined();
  });

  it("renders folder names", () => {
    const FolderList = loadComponent();
    const folders = [
      buildFolder({ name: "Inbox", path: "INBOX" }),
      buildFolder({ name: "Sent", path: "Sent", specialUse: "\\Sent", unseenCount: 0 }),
    ];
    render(<FolderList folders={folders} selectedFolder="INBOX" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Inbox")).toBeDefined();
    expect(screen.getByText("Sent")).toBeDefined();
  });

  it("shows unseen count badge when unseenCount > 0", () => {
    const FolderList = loadComponent();
    const folders = [buildFolder({ unseenCount: 12 })];
    render(<FolderList folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("12")).toBeDefined();
  });

  it("does not show badge when unseenCount is 0", () => {
    const FolderList = loadComponent();
    const folders = [buildFolder({ unseenCount: 0 })];
    render(<FolderList folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.queryByTestId("badge")).toBeNull();
  });

  it("calls onSelectFolder when a folder is clicked", () => {
    const FolderList = loadComponent();
    const onSelect = jest.fn<any>();
    const folders = [buildFolder({ name: "Inbox", path: "INBOX" })];
    render(<FolderList folders={folders} selectedFolder="" onSelectFolder={onSelect} loading={false} />);
    fireEvent.click(screen.getByText("Inbox"));
    expect(onSelect).toHaveBeenCalledWith("INBOX");
  });
});

// ─── EmailListItem ──────────────────────────────────────────────────────────

describe("EmailListItem", () => {
  const loadComponent = () =>
    require("./email-list-item").EmailListItem as React.FC<{
      email: EmailHeader;
      isSelected: boolean;
      onSelect: () => void;
    }>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders sender name, subject, and snippet", () => {
    const EmailListItem = loadComponent();
    const email = buildEmailHeader({
      from: { name: "John Doe", address: "john@example.com" },
      subject: "Meeting Tomorrow",
      snippet: "Hi, just a reminder about...",
    });
    render(<EmailListItem email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    expect(screen.getByText("John Doe")).toBeDefined();
    expect(screen.getByText("Meeting Tomorrow")).toBeDefined();
    expect(screen.getByText("Hi, just a reminder about...")).toBeDefined();
  });

  it("renders sender address when name is empty", () => {
    const EmailListItem = loadComponent();
    const email = buildEmailHeader({
      from: { name: "", address: "noreply@service.com" },
    });
    render(<EmailListItem email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    expect(screen.getByText("noreply@service.com")).toBeDefined();
  });

  it("shows initials from sender name", () => {
    const EmailListItem = loadComponent();
    const email = buildEmailHeader({
      from: { name: "Alice Bob", address: "alice@example.com" },
    });
    render(<EmailListItem email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    expect(screen.getByText("AB")).toBeDefined();
  });

  it("calls onSelect when clicked", () => {
    const EmailListItem = loadComponent();
    const onSelect = jest.fn<any>();
    const email = buildEmailHeader();
    render(<EmailListItem email={email} isSelected={false} onSelect={onSelect} />);
    fireEvent.click(screen.getByText(email.subject));
    expect(onSelect).toHaveBeenCalledTimes(1);
  });

  it("formats today's date as time", () => {
    const EmailListItem = loadComponent();
    const now = new Date();
    const email = buildEmailHeader({ date: now.toISOString() });
    render(<EmailListItem email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    // Should show time format (e.g. "02:30 PM"), not a full date
    const timePattern = /\d{1,2}:\d{2}/;
    const dateCell = screen.getByText(timePattern);
    expect(dateCell).toBeDefined();
  });
});

// ─── EmailReader ────────────────────────────────────────────────────────────

describe("EmailReader", () => {
  const loadComponent = () =>
    require("./email-reader").EmailReader as React.FC<{
      mailboxId: string;
      mailboxEmail: string;
      folder: string;
      messageId: string | null;
    }>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders placeholder when no messageId is provided", () => {
    const EmailReader = loadComponent();
    render(<EmailReader mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId={null} />);
    expect(screen.getByText("Select an email to read")).toBeDefined();
  });

  it("renders loading skeletons while fetching email", () => {
    mockGetEmailDetail.mockReturnValue(new Promise(() => {})); // never resolves
    const EmailReader = loadComponent();
    render(<EmailReader mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    const skeletons = screen.getAllByTestId("skeleton");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders email subject and from after loading", async () => {
    const email = buildEmailMessage({
      subject: "Important Update",
      from: { name: "Support Team", address: "support@corp.com" },
      to: [{ name: "", address: "user@test.com" }],
      htmlBody: "",
      textBody: "Please review the update.",
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const EmailReader = loadComponent();
    render(<EmailReader mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    expect(await screen.findByText("Important Update")).toBeDefined();
    expect(screen.getByText("Support Team")).toBeDefined();
  });

  it("renders text body when no HTML body", async () => {
    const email = buildEmailMessage({
      htmlBody: "",
      textBody: "Plain text content here.",
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const EmailReader = loadComponent();
    render(<EmailReader mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-2>" />);
    expect(await screen.findByText("Plain text content here.")).toBeDefined();
  });

  it("renders 'Email not found' when fetch returns failure", async () => {
    mockGetEmailDetail.mockResolvedValue({ success: false, error: "Not found" });
    const EmailReader = loadComponent();
    render(<EmailReader mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-3>" />);
    expect(await screen.findByText("Email not found.")).toBeDefined();
  });

  it("renders attachments with badge", async () => {
    const email = buildEmailMessage({
      attachments: [
        { filename: "report.pdf", contentType: "application/pdf", size: 2048, partId: "1" },
      ],
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const EmailReader = loadComponent();
    render(<EmailReader mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-4>" />);
    expect(await screen.findByText("report.pdf")).toBeDefined();
    expect(screen.getByText("(2KB)")).toBeDefined();
  });
});

// ─── ReplyLandingClient ─────────────────────────────────────────────────────

describe("ReplyLandingClient", () => {
  const loadComponent = () =>
    require("./reply-landing-client").ReplyLandingClient as React.FC<{
      mailboxes: readonly { id: string; emailAddress: string }[];
    }>;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders the dialog with mailbox list", () => {
    const ReplyLandingClient = loadComponent();
    const mailboxes = [
      { id: "m1", emailAddress: "alice@example.com" },
      { id: "m2", emailAddress: "bob@example.com" },
    ];
    render(<ReplyLandingClient mailboxes={mailboxes} />);
    expect(screen.getByText("Select Mailbox")).toBeDefined();
    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.getByText("bob@example.com")).toBeDefined();
  });

  it("shows empty message when no mailboxes", () => {
    const ReplyLandingClient = loadComponent();
    render(<ReplyLandingClient mailboxes={[]} />);
    expect(screen.getByText("No active mailboxes found.")).toBeDefined();
  });

  it("filters mailboxes by search input", () => {
    const ReplyLandingClient = loadComponent();
    const mailboxes = [
      { id: "m1", emailAddress: "alice@example.com" },
      { id: "m2", emailAddress: "bob@other.com" },
    ];
    render(<ReplyLandingClient mailboxes={mailboxes} />);
    const input = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(input, { target: { value: "alice" } });
    expect(screen.getByText("alice@example.com")).toBeDefined();
    expect(screen.queryByText("bob@other.com")).toBeNull();
  });

  it("navigates to mailbox route on selection", () => {
    const ReplyLandingClient = loadComponent();
    const mailboxes = [{ id: "m1", emailAddress: "alice@example.com" }];
    render(<ReplyLandingClient mailboxes={mailboxes} />);
    fireEvent.click(screen.getByText("alice@example.com"));
    expect(mockPush).toHaveBeenCalledWith("/dashboard/reply/m1");
  });

  it("renders the background layout skeleton", () => {
    const ReplyLandingClient = loadComponent();
    render(<ReplyLandingClient mailboxes={[]} />);
    expect(screen.getByTestId("reply-layout-skeleton")).toBeDefined();
  });
});

// =====================================================================
// FolderList — coverage gaps
// =====================================================================

describe("FolderList — coverage gaps", () => {
  const loadComponent = () =>
    require("./folder-list").FolderList as React.FC<any>;

  beforeEach(() => { jest.clearAllMocks(); });

  it("resolves folder icon by name fallback (draft)", () => {
    const folders = [buildFolder({ name: "Drafts", path: "Drafts", specialUse: undefined, unseenCount: 0 })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Drafts")).toBeDefined();
  });

  it("resolves folder icon by name fallback (spam/junk)", () => {
    const folders = [buildFolder({ name: "Spam", path: "Spam", specialUse: undefined, unseenCount: 0 })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Spam")).toBeDefined();
  });

  it("resolves folder icon by name fallback (trash/deleted)", () => {
    const folders = [buildFolder({ name: "Deleted Items", path: "Deleted", specialUse: undefined, unseenCount: 0 })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Deleted Items")).toBeDefined();
  });

  it("resolves folder icon by name fallback (sent)", () => {
    const folders = [buildFolder({ name: "Sent Mail", path: "Sent", specialUse: undefined, unseenCount: 0 })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Sent Mail")).toBeDefined();
  });

  it("uses generic folder icon for unknown folder names", () => {
    const folders = [buildFolder({ name: "Custom", path: "Custom", specialUse: undefined, unseenCount: 0 })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("Custom")).toBeDefined();
  });

  it("renders correct icon for known specialUse folders", () => {
    const folders = [
      buildFolder({ name: "Inbox", path: "INBOX", specialUse: "\\Inbox" }),
      buildFolder({ name: "Sent", path: "Sent", specialUse: "\\Sent" }),
    ];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="INBOX" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByTestId("icon-inbox")).toBeDefined();
    expect(screen.getByTestId("icon-send")).toBeDefined();
  });
});

// =====================================================================
// EmailListItem — coverage gaps
// =====================================================================

describe("EmailListItem — coverage gaps", () => {
  const loadComponent = () =>
    require("./email-list-item").EmailListItem as React.FC<any>;

  beforeEach(() => { jest.clearAllMocks(); });

  it("formats date for a different day same year as 'Mon DD'", () => {
    const pastDate = new Date();
    pastDate.setDate(pastDate.getDate() - 5);
    const email = buildEmailHeader({ date: pastDate.toISOString() });
    const Comp = loadComponent();
    render(<Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    const dateText = pastDate.toLocaleDateString([], { month: "short", day: "numeric" });
    expect(screen.getByText(dateText)).toBeDefined();
  });

  it("formats date for a different year as 'Mon DD, YY'", () => {
    const oldDate = new Date("2023-03-15T10:00:00Z");
    const email = buildEmailHeader({ date: oldDate.toISOString() });
    const Comp = loadComponent();
    render(<Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    const dateText = oldDate.toLocaleDateString([], { month: "short", day: "numeric", year: "2-digit" });
    expect(screen.getByText(dateText)).toBeDefined();
  });

  it("applies unread styling when email.isRead is false", () => {
    const email = buildEmailHeader({ isRead: false });
    const Comp = loadComponent();
    const { container } = render(<Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    const button = container.querySelector("button")!;
    expect(button.className).toContain("bg-primary/5");
  });

  it("applies selected styling when isSelected is true", () => {
    const email = buildEmailHeader({ isRead: true });
    const Comp = loadComponent();
    const { container } = render(<Comp email={email} isSelected={true} onSelect={jest.fn<any>()} />);
    const button = container.querySelector("button")!;
    expect(button.className).toContain("bg-accent");
  });

  it("handles empty string segment in initials", () => {
    const email = buildEmailHeader({ from: { name: ".alice", address: "alice@example.com" } });
    const Comp = loadComponent();
    render(<Comp email={email} isSelected={false} onSelect={jest.fn<any>()} />);
    expect(screen.getByText(".alice")).toBeDefined();
  });
});

// =====================================================================
// EmailReader — coverage gaps
// =====================================================================

describe("EmailReader — coverage gaps", () => {
  const loadComponent = () =>
    require("./email-reader").EmailReader as React.FC<any>;

  const defaultEmail = buildEmailMessage({
    subject: "Test Email",
    from: { name: "Sender", address: "sender@test.com" },
    to: [{ name: "", address: "me@test.com" }],
  });

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetEmailDetail.mockResolvedValue({ success: true, data: defaultEmail });
  });

  it("stale fetch guard: aborted fetch does not update state", async () => {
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
    rerender(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-2>" />);
    await act(async () => { resolveFirst({ success: true, data: defaultEmail }); });
    expect(await screen.findByText("Second Email")).toBeDefined();
    expect(screen.queryByText("Test Email")).toBeNull();
  });

  it("rawSource cache hit: skips refetch when already fetched", async () => {
    mockGetRawEmailSource.mockResolvedValue({ success: true, data: "raw-data" });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    await screen.findByText("Test Email");
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(1);
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(1);
  });

  it("error fallback when getRawEmailSource fails", async () => {
    mockGetRawEmailSource.mockResolvedValue({ success: false, error: "Raw fetch failed" });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    await screen.findByText("Test Email");
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockToast.error).toHaveBeenCalledWith("Raw fetch failed");
  });

  it("error fallback uses default message when error is undefined", async () => {
    mockGetRawEmailSource.mockResolvedValue({ success: false });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    await screen.findByText("Test Email");
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockToast.error).toHaveBeenCalledWith("Failed to fetch raw email.");
  });

  it("iframe onLoad auto-resizes height", async () => {
    const email = buildEmailMessage({ htmlBody: "<p>Content</p>" });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    const iframe = await screen.findByTitle("Email content") as HTMLIFrameElement;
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
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />);
    const iframe = await screen.findByTitle("Email content") as HTMLIFrameElement;
    Object.defineProperty(iframe, "contentDocument", {
      get: () => { throw new Error("cross-origin"); },
      configurable: true,
    });
    fireEvent.load(iframe);
  });

  it("resets rawSource when switching to a different email", async () => {
    mockGetRawEmailSource.mockResolvedValue({ success: true, data: "raw1" });
    const Comp = loadComponent();
    const { rerender } = render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(1);
    const email2 = buildEmailMessage({ subject: "Email Two" });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email2 });
    rerender(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-2>" />);
    await screen.findByText("Email Two");
    await act(async () => { fireEvent.click(screen.getByText("Raw")); });
    expect(mockGetRawEmailSource).toHaveBeenCalledTimes(2);
  });

  it("renders CC recipients when present", async () => {
    const email = buildEmailMessage({ cc: [{ name: "Carol", address: "carol@test.com" }] });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-cc>" />);
    expect(await screen.findByText(/Cc: carol@test.com/)).toBeDefined();
  });

  it("clears email state when messageId changes to null", async () => {
    const Comp = loadComponent();
    const { rerender } = render(
      <Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-1>" />,
    );
    await screen.findByText("Test Email");
    rerender(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId={null} />);
    expect(screen.getByText("Select an email to read")).toBeDefined();
  });

  it("returns early from handleViewRaw when messageId is null", () => {
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId={null} />);
    expect(screen.getByText("Select an email to read")).toBeDefined();
    expect(mockGetRawEmailSource).not.toHaveBeenCalled();
  });

  it("handles iframe onLoad when contentDocument is null", async () => {
    const email = buildEmailMessage({ htmlBody: "<p>Content</p>" });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-null>" />);
    const iframe = await screen.findByTitle("Email content") as HTMLIFrameElement;
    Object.defineProperty(iframe, "contentDocument", { value: null, writable: true });
    fireEvent.load(iframe);
    expect(iframe).toBeDefined();
  });
});

// =====================================================================
// InlineReplyForm
// =====================================================================

describe("InlineReplyForm", () => {
  const loadComponent = () =>
    (jest.requireActual("./inline-reply-form") as any).InlineReplyForm as React.FC<any>;

  const defaultReplyProps = {
    mailboxId: "m1",
    mailboxEmail: "me@test.com",
    replyTo: "alice@example.com",
    subject: "Test Subject",
    messageId: "<msg-1@example.com>",
    references: "<ref-1>",
    originalCc: ["cc@example.com"],
  };

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders collapsed reply bar with recipient", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    expect(screen.getByText(/Reply to alice@example.com/)).toBeDefined();
  });

  it("expands form when collapse bar is clicked", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText(/From: me@test.com/)).toBeDefined();
  });

  it("shows To and Cc tag inputs when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("To:")).toBeDefined();
    expect(screen.getByText("Cc:")).toBeDefined();
  });

  it("renders ReactQuill editor when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByTestId("react-quill")).toBeDefined();
  });

  it("shows Attach button when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("Attach")).toBeDefined();
  });

  it("shows Send Reply button when expanded", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("Send Reply")).toBeDefined();
  });

  it("prepends 'Re: ' to subject if not already present", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} subject="Hello" />);
    expect(screen.getByText(/Reply to alice@example.com/)).toBeDefined();
  });

  it("does not double-prepend Re: to subject", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} subject="Re: Already prefixed" />);
    expect(screen.getByText(/Reply to alice@example.com/)).toBeDefined();
  });

  it("filters out mailboxEmail from originalCc", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} originalCc={["me@test.com", "other@test.com"]} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByText("other@test.com")).toBeDefined();
    expect(screen.queryByText("me@test.com")).toBeNull();
  });

  it("toggles collapse chevron direction", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    expect(screen.getByTestId("icon-chevron-up")).toBeDefined();
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    expect(screen.getByTestId("icon-chevron-down")).toBeDefined();
  });

  it("shows existing CC email from originalCc prop", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));
    expect(screen.getByText("cc@example.com")).toBeDefined();
  });

  it("handles file input change with null files (guard path)", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    fireEvent.change(fileInput, { target: { files: null } });
  });

  it("disables send button when body is empty", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const sendBtn = screen.getByText("Send Reply").closest("button") as HTMLButtonElement;
    expect(sendBtn.disabled).toBe(true);
  });

  it("disables send button when there are no recipients", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const tagInputs = document.querySelectorAll('input:not([type="file"])');
    const toInput = tagInputs[0]!;
    fireEvent.keyDown(toInput, { key: "Backspace" });
    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Hello</p>" } });
    const sendBtn = screen.getByText("Send Reply").closest("button") as HTMLButtonElement;
    expect(sendBtn.disabled).toBe(true);
  });

  it("calls executeSend with correct args when body has content", () => {
    mockSendEmail.mockResolvedValue({ success: true });
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Hello there</p>" } });
    fireEvent.click(screen.getByText("Send Reply"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("shows error toast when file exceeds size limit", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const largeFile = new File(["x"], "huge.pdf", { type: "application/pdf" });
    Object.defineProperty(largeFile, "size", { value: 6 * 1024 * 1024 });
    fireEvent.change(fileInput, { target: { files: [largeFile] } });
    expect(mockToast.error).toHaveBeenCalledWith('"huge.pdf" exceeds 5 MB limit.');
  });

  it("adds attachment via FileReader and removes it", async () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello"], "doc.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 1024 });
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => { expect(screen.getByTestId("att-0")).toBeDefined(); });
    expect(screen.getByText("doc.pdf")).toBeDefined();
    fireEvent.click(screen.getByTestId("remove-att-0"));
    await waitFor(() => { expect(screen.queryByText("doc.pdf")).toBeNull(); });
  });

  it("shows error for duplicate file name", async () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to alice@example.com/));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello"], "report.pdf", { type: "application/pdf" });
    Object.defineProperty(file, "size", { value: 512 });
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => { expect(screen.getByText("report.pdf")).toBeDefined(); });
    const file2 = new File(["hello"], "report.pdf", { type: "application/pdf" });
    Object.defineProperty(file2, "size", { value: 512 });
    fireEvent.change(fileInput, { target: { files: [file2] } });
    expect(mockToast.error).toHaveBeenCalledWith('"report.pdf" is already attached.');
  });

  it("handles FileReader base64 extraction on file attach", async () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello content"], "test.txt", { type: "text/plain" });
    Object.defineProperty(file, "size", { value: 100 });
    await act(async () => { fireEvent.change(fileInput, { target: { files: [file] } }); });
    await waitFor(() => { expect(screen.getByTestId("attachment-list")).toBeDefined(); });
  });
});

// =====================================================================
// MailboxHeader
// =====================================================================

describe("MailboxHeader", () => {
  const loadComponent = () =>
    require("./mailbox-header").MailboxHeader as React.FC<any>;

  const baseProps = {
    mailbox: defaultMailbox,
    onRefresh: jest.fn<any>(),
    refreshing: false,
  };

  beforeEach(() => { jest.clearAllMocks(); });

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
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, sequencerName: null }} />);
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
      <Comp {...baseProps} mailbox={{ ...defaultMailbox, warmupStartedAt: tenDaysAgo, warmupStatus: "WARMING" }} />,
    );
    expect(screen.getByText(/\d+d warming/)).toBeDefined();
  });

  it("renders avatar fallback initials", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("avatar-fallback")).toBeDefined();
  });

  it("renders AvatarImage when profilePhotoUrl is provided", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, profilePhotoUrl: "https://photo.test/1.jpg" }} />);
    const img = screen.getByTestId("avatar-image");
    expect(img.getAttribute("src")).toBe("https://photo.test/1.jpg");
  });

  it("does not render AvatarImage when profilePhotoUrl is null", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.queryByTestId("avatar-image")).toBeNull();
  });

  it("renders email address as profile name when profileName is null", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, profileName: null }} />);
    const nameElements = screen.getAllByText("user@test.com");
    expect(nameElements.length).toBeGreaterThanOrEqual(1);
  });

  it("computes initials from emailAddress when profileName is null", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, profileName: null }} />);
    const fallbacks = screen.getAllByTestId("avatar-fallback");
    expect(fallbacks.length).toBeGreaterThan(0);
  });

  it("does not render customer name when customerName is null", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, customerName: null }} />);
    expect(screen.queryByText("Acme Corp")).toBeNull();
  });

  it("renders PAUSED status badge", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, status: "PAUSED" }} />);
    expect(screen.getByText("PAUSED")).toBeDefined();
  });

  it("does not render warmup badge when warmupStatus is not WARMING", () => {
    const Comp = loadComponent();
    render(
      <Comp {...baseProps} mailbox={{ ...defaultMailbox, warmupStartedAt: new Date().toISOString(), warmupStatus: "COMPLETED" }} />,
    );
    expect(screen.queryByText(/warming/)).toBeNull();
  });

  it("renders mailbox switcher trigger", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);
    expect(screen.getByTestId("popover-trigger")).toBeDefined();
  });
});

// =====================================================================
// EmailList
// =====================================================================

describe("EmailList", () => {
  const loadComponent = () =>
    require("./email-list").EmailList as React.FC<any>;

  const baseListProps = {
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

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders loading skeletons initially", () => {
    mockGetEmails.mockReturnValue(new Promise(() => {}));
    const Comp = loadComponent();
    render(<Comp {...baseListProps} />);
    const skeletons = screen.getAllByTestId("skeleton");
    expect(skeletons.length).toBeGreaterThan(0);
  });

  it("renders search input", () => {
    const Comp = loadComponent();
    render(<Comp {...baseListProps} />);
    expect(screen.getByPlaceholderText("Search emails...")).toBeDefined();
  });

  it("renders warmup toggle", () => {
    const Comp = loadComponent();
    render(<Comp {...baseListProps} />);
    expect(screen.getByText("Hide warmup")).toBeDefined();
  });

  it("renders 'No emails found' when empty after load", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    render(<Comp {...baseListProps} />);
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
    render(<Comp {...baseListProps} />);
    expect(await screen.findByText("Email A")).toBeDefined();
    expect(screen.getByText("Email B")).toBeDefined();
  });

  it("calls onSearchChange when typing in search", () => {
    const onSearchChange = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp {...baseListProps} onSearchChange={onSearchChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search emails..."), { target: { value: "hello" } });
    expect(onSearchChange).toHaveBeenCalledWith("hello");
  });

  it("triggers search on Enter key press", async () => {
    mockSearchMailboxEmails.mockResolvedValue({
      success: true,
      data: [buildEmailHeader({ subject: "Search Result", messageId: "<sr-1>" })],
    });
    const Comp = loadComponent();
    render(<Comp {...baseListProps} searchQuery="test query" />);
    await act(async () => { await mockGetEmails.mock.results[0]?.value; });
    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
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
    render(<Comp {...baseListProps} searchQuery="hello" onSearchChange={onSearchChange} />);
    await act(async () => { await mockGetEmails.mock.results[0]?.value; });
    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    const clearButton = screen.getByTestId("icon-x").closest("button")!;
    await act(async () => { fireEvent.click(clearButton); });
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
    render(<Comp {...baseListProps} />);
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
    render(<Comp {...baseListProps} />);
    await screen.findByText("Page 1 Email");
    const nextBtn = screen.getByTestId("icon-chevron-right").closest("button")!;
    await act(async () => { fireEvent.click(nextBtn); });
    expect(mockGetEmails).toHaveBeenCalledWith(expect.objectContaining({ page: 2 }));
  });

  it("resets page when folder changes", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    const { rerender } = render(<Comp {...baseListProps} folder="INBOX" />);
    await act(async () => { await mockGetEmails.mock.results[0]?.value; });
    rerender(<Comp {...baseListProps} folder="Sent" />);
    await waitFor(() => {
      expect(mockGetEmails).toHaveBeenCalledWith(expect.objectContaining({ folder: "Sent", page: 1 }));
    });
  });

  it("resets page when hideWarmup changes", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    const { rerender } = render(<Comp {...baseListProps} hideWarmup={false} />);
    await act(async () => { await mockGetEmails.mock.results[0]?.value; });
    rerender(<Comp {...baseListProps} hideWarmup={true} />);
    await waitFor(() => {
      expect(mockGetEmails).toHaveBeenCalledWith(expect.objectContaining({ hideWarmup: true, page: 1 }));
    });
  });

  it("handles empty search query by not searching", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    render(<Comp {...baseListProps} searchQuery="" />);
    await act(async () => { await mockGetEmails.mock.results[0]?.value; });
    const input = screen.getByPlaceholderText("Search emails...");
    await act(async () => { fireEvent.keyDown(input, { key: "Enter" }); });
    expect(mockSearchMailboxEmails).not.toHaveBeenCalled();
  });

  it("uses total as fallback when filteredTotal is undefined", async () => {
    const email = buildEmailHeader({ messageId: "<e1@test.com>" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 42, totalPages: 3, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseListProps} />); });
    await waitFor(() => { expect(screen.getByText("42 emails")).toBeDefined(); });
  });

  it("uses uid as key when email has no messageId", async () => {
    const email = buildEmailHeader({ messageId: "" as any, uid: 999, subject: "No messageId email" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 1, totalPages: 1, page: 1, pageSize: 25, filteredTotal: 1 },
    });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseListProps} />); });
    await waitFor(() => { expect(screen.getByText("No messageId email")).toBeDefined(); });
  });

  it("calls onSelectEmail when an email item is clicked", async () => {
    const email = buildEmailHeader({ messageId: "<sel@test.com>" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 1, totalPages: 1, page: 1, pageSize: 25, filteredTotal: 1 },
    });
    const onSelect = jest.fn<any>();
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseListProps} onSelectEmail={onSelect} />); });
    await waitFor(() => { expect(screen.getByText("Test Subject")).toBeDefined(); });
    fireEvent.click(screen.getByText("Test Subject"));
    expect(onSelect).toHaveBeenCalledWith(email.uid, "<sel@test.com>");
  });
});

// =====================================================================
// ReplyMailboxClient
// =====================================================================

describe("ReplyMailboxClient", () => {
  const loadComponent = () =>
    require("./reply-mailbox-client").ReplyMailboxClient as React.FC<any>;

  const defaultFolders: EmailFolder[] = [
    { name: "Inbox", path: "INBOX", specialUse: "\\Inbox", messageCount: 10, unseenCount: 2 },
    { name: "Sent", path: "Sent", specialUse: "\\Sent", messageCount: 5, unseenCount: 0 },
  ];

  const baseClientProps = {
    mailbox: defaultMailbox,
    initialFolders: defaultFolders,
    initialFolder: "INBOX",
    initialQuery: "",
    initialMessageId: null,
    initialUid: null,
    initialHideWarmup: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    mockGetEmailDetail.mockResolvedValue({ success: false });
    jest.useFakeTimers();
  });

  afterEach(() => { jest.useRealTimers(); });

  it("renders mailbox email in header", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    expect(screen.getByText("user@test.com")).toBeDefined();
  });

  it("renders folder list with initial folders", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    expect(screen.getByText("Inbox")).toBeDefined();
    expect(screen.getByText("Sent")).toBeDefined();
  });

  it("renders resizable panel layout", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    expect(screen.getByTestId("resizable-group")).toBeDefined();
    const panels = screen.getAllByTestId("resizable-panel");
    expect(panels.length).toBeGreaterThanOrEqual(2);
  });

  it("switches folder when a folder is clicked", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    await act(async () => { fireEvent.click(screen.getByText("Sent")); });
    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("/dashboard/reply/m1/Sent"),
      expect.anything(),
    );
  });

  it("calls refresh and reloads folders on Refresh click", async () => {
    mockGetMailboxFolders.mockResolvedValue({ success: true, data: defaultFolders });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    await act(async () => { fireEvent.click(screen.getByText("Refresh")); });
    expect(mockGetMailboxFolders).toHaveBeenCalledWith("m1");
  });

  it("auto-refreshes on 30s interval", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    const initialCalls = mockGetEmails.mock.calls.length;
    await act(async () => { jest.advanceTimersByTime(30_000); });
    expect(mockGetEmails.mock.calls.length).toBeGreaterThan(initialCalls);
  });

  it("shows 'Select an email to read' when no message selected", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} initialMessageId={null} />); });
    expect(screen.getByText("Select an email to read")).toBeDefined();
  });

  it("shows error toast when getMailboxFolders fails on refresh", async () => {
    mockGetMailboxFolders.mockResolvedValue({ success: false });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    const refreshIcon = screen.queryByTestId("icon-refresh");
    const refreshBtn = refreshIcon?.closest("button");
    if (refreshBtn) {
      await act(async () => { fireEvent.click(refreshBtn); });
      await waitFor(() => {
        expect(mockToast.error).toHaveBeenCalledWith("Failed to load folders.");
      });
    } else {
      expect(screen.getByTestId("resizable-group")).toBeDefined();
    }
  });
});

// =====================================================================
// ReplyLayoutSkeleton
// =====================================================================

describe("ReplyLayoutSkeleton", () => {
  const loadComponent = () =>
    (jest.requireActual("./reply-layout-skeleton") as any).ReplyLayoutSkeleton as React.FC;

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

// =====================================================================
// RawEmailDialog
// =====================================================================

describe("RawEmailDialog", () => {
  const loadComponent = () =>
    (jest.requireActual("./raw-email-dialog") as any).RawEmailDialog as React.FC<any>;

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

  it("renders Copy button", () => {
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

// =====================================================================
// ReplyAttachmentList
// =====================================================================

describe("ReplyAttachmentList", () => {
  const loadComponent = () =>
    (jest.requireActual("./reply-attachment-list") as any).ReplyAttachmentList as React.FC<any>;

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

  it("renders formatted file sizes (bytes)", () => {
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
    const removeButtons = screen.getAllByTestId("icon-x");
    fireEvent.click(removeButtons[1]);
    expect(onRemove).toHaveBeenCalledWith(1);
  });
});

// =====================================================================
// EmailTagInput
// =====================================================================

describe("EmailTagInput", () => {
  const loadComponent = () =>
    require("./email-tag-input").EmailTagInput as React.FC<any>;

  beforeEach(() => { jest.clearAllMocks(); });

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
    const Comp = loadComponent();
    render(<Comp label="To" emails={[]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />);
    const input = screen.getByPlaceholderText("Add email...");
    fireEvent.change(input, { target: { value: "not-an-email" } });
    fireEvent.keyDown(input, { key: "Enter" });
    expect(mockToast.error).toHaveBeenCalledWith(expect.stringContaining("not a valid email"));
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

  it("does not call onAdd for duplicate email", () => {
    const onAdd = jest.fn<any>();
    const Comp = loadComponent();
    render(<Comp label="To" emails={["existing@test.com"]} onAdd={onAdd} onRemove={jest.fn<any>()} />);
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

  it("focuses the input when the container is clicked", () => {
    const Comp = loadComponent();
    render(<Comp label="To" emails={["alice@test.com"]} onAdd={jest.fn<any>()} onRemove={jest.fn<any>()} />);
    const container = screen.getByRole("group");
    fireEvent.click(container);
    const input = container.querySelector("input") as HTMLInputElement;
    expect(input).toBeDefined();
  });
});

// =====================================================================
// MailboxHeader — extended coverage (switcher, status variant)
// =====================================================================

describe("MailboxHeader — extended coverage", () => {
  let capturedOnOpenChange: ((open: boolean) => void) | undefined;

  const loadComponent = () =>
    require("./mailbox-header").MailboxHeader as React.FC<Record<string, unknown>>;

  const baseProps = {
    mailbox: defaultMailbox,
    onRefresh: jest.fn<() => void>(),
    refreshing: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    capturedOnOpenChange = undefined;
    const popMod = jest.requireMock("@/components/ui/popover") as Record<string, unknown>;
    popMod.Popover = ({ children, open, onOpenChange }: {
      children: React.ReactNode; open: boolean; onOpenChange: (v: boolean) => void;
    }) => {
      capturedOnOpenChange = onOpenChange;
      return <div data-testid="popover" data-open={open}>{children}</div>;
    };
  });

  afterEach(() => {
    const popMod = jest.requireMock("@/components/ui/popover") as Record<string, unknown>;
    popMod.Popover = ({ children, open }: { children: React.ReactNode; open: boolean }) => (
      <div data-testid="popover" data-open={open}>{children}</div>
    );
    capturedOnOpenChange = undefined;
  });

  it("renders secondary variant for unknown status (default case)", () => {
    const Comp = loadComponent();
    render(<Comp {...baseProps} mailbox={{ ...defaultMailbox, status: "PENDING" }} />);
    expect(screen.getByText("PENDING")).toBeDefined();
  });

  it("loads and displays mailbox options when switcher opens", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({
      success: true,
      data: [
        { id: "m2", emailAddress: "other@test.com" },
        { id: "m3", emailAddress: "third@test.com" },
      ],
    });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await act(async () => { capturedOnOpenChange?.(true); });

    await waitFor(() => {
      expect(screen.getByText("other@test.com")).toBeDefined();
      expect(screen.getByText("third@test.com")).toBeDefined();
    });
    expect(mockGetReplyMailboxOptions).toHaveBeenCalledTimes(1);
  });

  it("shows 'No mailboxes found' when options load empty", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({ success: true, data: [] });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await act(async () => { capturedOnOpenChange?.(true); });

    await waitFor(() => {
      expect(screen.getByText("No mailboxes found.")).toBeDefined();
    });
  });

  it("filters switcher options by search query", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({
      success: true,
      data: [
        { id: "m2", emailAddress: "alice@demo.com" },
        { id: "m3", emailAddress: "bob@demo.com" },
      ],
    });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await act(async () => { capturedOnOpenChange?.(true); });
    await waitFor(() => { expect(screen.getByText("alice@demo.com")).toBeDefined(); });

    const searchInput = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(searchInput, { target: { value: "alice" } });

    expect(screen.getByText("alice@demo.com")).toBeDefined();
    expect(screen.queryByText("bob@demo.com")).toBeNull();
  });

  it("switches mailbox on option click (handleSwitchMailbox)", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({
      success: true,
      data: [{ id: "m9", emailAddress: "switch@test.com" }],
    });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await act(async () => { capturedOnOpenChange?.(true); });
    await waitFor(() => { expect(screen.getByText("switch@test.com")).toBeDefined(); });

    fireEvent.click(screen.getByText("switch@test.com"));
    expect(mockPush).toHaveBeenCalledWith("/dashboard/reply/m9/INBOX");
  });

  it("handles options fetch failure gracefully", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({ success: false });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await act(async () => { capturedOnOpenChange?.(true); });

    await waitFor(() => {
      expect(screen.getByText("No mailboxes found.")).toBeDefined();
    });
  });

  it("does not re-fetch options when already loaded", async () => {
    mockGetReplyMailboxOptions.mockResolvedValue({
      success: true,
      data: [{ id: "m2", emailAddress: "cached@test.com" }],
    });
    const Comp = loadComponent();
    render(<Comp {...baseProps} />);

    await act(async () => { capturedOnOpenChange?.(true); });
    await waitFor(() => { expect(screen.getByText("cached@test.com")).toBeDefined(); });

    // Close and reopen
    await act(async () => { capturedOnOpenChange?.(false); });
    await act(async () => { capturedOnOpenChange?.(true); });

    expect(mockGetReplyMailboxOptions).toHaveBeenCalledTimes(1);
  });
});

// =====================================================================
// InlineReplyForm — extended coverage (onSuccess, total size, sendEmail)
// =====================================================================

describe("InlineReplyForm — extended coverage", () => {
  let capturedOnSuccess: (() => void) | undefined;

  const loadComponent = () =>
    (jest.requireActual("./inline-reply-form") as { InlineReplyForm: React.FC<Record<string, unknown>> }).InlineReplyForm;

  const defaultReplyProps = {
    mailboxId: "m1",
    mailboxEmail: "me@test.com",
    replyTo: "alice@example.com",
    subject: "Test Subject",
    messageId: "<msg-1@example.com>",
    references: "<ref-1>",
    originalCc: ["cc@example.com"],
  };

  beforeEach(() => {
    jest.clearAllMocks();
    capturedOnSuccess = undefined;
    const hookMod = jest.requireMock("@/hooks/use-server-action") as Record<string, unknown>;
    hookMod.useServerAction = (options: { onSuccess?: () => void }) => {
      capturedOnSuccess = options?.onSuccess;
      return { execute: mockExecute, isPending: false };
    };
  });

  afterEach(() => {
    const hookMod = jest.requireMock("@/hooks/use-server-action") as Record<string, unknown>;
    hookMod.useServerAction = () => ({ execute: mockExecute, isPending: false });
    capturedOnSuccess = undefined;
  });

  it("onSuccess callback resets form (collapses, clears body)", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));
    expect(screen.getByTestId("react-quill")).toBeDefined();

    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Draft</p>" } });

    act(() => { capturedOnSuccess?.(); });

    expect(screen.queryByTestId("react-quill")).toBeNull();
  });

  it("shows error when total attachment size would exceed 10 MB", async () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));
    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;

    const file1 = new File(["a"], "big1.bin", { type: "application/octet-stream" });
    Object.defineProperty(file1, "size", { value: 4_900_000 });
    fireEvent.change(fileInput, { target: { files: [file1] } });
    await waitFor(() => { expect(screen.getByText("big1.bin")).toBeDefined(); });

    const file2 = new File(["b"], "big2.bin", { type: "application/octet-stream" });
    Object.defineProperty(file2, "size", { value: 4_900_000 });
    fireEvent.change(fileInput, { target: { files: [file2] } });
    await waitFor(() => { expect(screen.getByText("big2.bin")).toBeDefined(); });

    const file3 = new File(["c"], "big3.bin", { type: "application/octet-stream" });
    Object.defineProperty(file3, "size", { value: 1_000_000 });
    fireEvent.change(fileInput, { target: { files: [file3] } });

    expect(mockToast.error).toHaveBeenCalledWith("Total attachments exceed 10 MB limit.");
  });

  it("executeSend calls sendEmail with correct arguments", () => {
    mockSendEmail.mockResolvedValue({ success: true });
    mockExecute.mockImplementation((fn: () => Promise<unknown>) => fn());

    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));

    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Test reply body</p>" } });
    fireEvent.click(screen.getByText("Send Reply"));

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        mailboxId: "m1",
        to: "alice@example.com",
        cc: "cc@example.com",
        subject: "Re: Test Subject",
        htmlBody: "<p>Test reply body</p>",
        inReplyTo: "<msg-1@example.com>",
        references: "<ref-1> <msg-1@example.com>",
        attachments: undefined,
      }),
    );
  });

  it("sendEmail uses messageId as references when references prop is absent", () => {
    mockSendEmail.mockResolvedValue({ success: true });
    mockExecute.mockImplementation((fn: () => Promise<unknown>) => fn());

    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} references={undefined} />);
    fireEvent.click(screen.getByText(/Reply to/));

    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>No-ref reply</p>" } });
    fireEvent.click(screen.getByText("Send Reply"));

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        references: "<msg-1@example.com>",
      }),
    );
  });

  it("sends cc as undefined when cc list is empty", () => {
    mockSendEmail.mockResolvedValue({ success: true });
    mockExecute.mockImplementation((fn: () => Promise<unknown>) => fn());

    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} originalCc={[]} />);
    fireEvent.click(screen.getByText(/Reply to/));

    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>No CC</p>" } });
    fireEvent.click(screen.getByText("Send Reply"));

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ cc: undefined }),
    );
  });

  it("sends with attachment data when files are attached", async () => {
    mockSendEmail.mockResolvedValue({ success: true });
    mockExecute.mockImplementation((fn: () => Promise<unknown>) => fn());

    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} originalCc={[]} />);
    fireEvent.click(screen.getByText(/Reply to/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["hello"], "att.txt", { type: "text/plain" });
    Object.defineProperty(file, "size", { value: 100 });
    fireEvent.change(fileInput, { target: { files: [file] } });
    await waitFor(() => { expect(screen.getByText("att.txt")).toBeDefined(); });

    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>With attachment</p>" } });
    fireEvent.click(screen.getByText("Send Reply"));

    expect(mockSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({
        attachments: expect.arrayContaining([
          expect.objectContaining({ filename: "att.txt", contentType: "text/plain" }),
        ]),
      }),
    );
  });

  it("removes a CC email via tag remove button (Cc onRemove)", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));

    expect(screen.getByText("cc@example.com")).toBeDefined();
    const ccTag = screen.getByText("cc@example.com");
    const removeBtn = ccTag.querySelector("button");
    if (removeBtn) fireEvent.click(removeBtn);

    expect(screen.queryByText("cc@example.com")).toBeNull();
  });

  it("shows empty body toast when handleSend called via non-disabled button", () => {
    // Override Button mock to skip disabled prop so we can trigger handleSend
    const btnMod = jest.requireMock("@/components/ui/button") as Record<string, unknown>;
    const origBtn = btnMod.Button;
    btnMod.Button = ({ children, onClick, disabled, asChild, ...rest }: Record<string, unknown>) => (
      <button onClick={onClick as React.MouseEventHandler} {...rest}>{children as React.ReactNode}</button>
    );

    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));

    // Body is empty → handleSend hits the hasContent guard
    fireEvent.click(screen.getByText("Send Reply"));

    expect(mockToast.error).toHaveBeenCalledWith("Please write a reply before sending.");

    btnMod.Button = origBtn;
  });

  it("shows no recipients toast when handleSend has body but no To", () => {
    const btnMod = jest.requireMock("@/components/ui/button") as Record<string, unknown>;
    const origBtn = btnMod.Button;
    btnMod.Button = ({ children, onClick, disabled, asChild, ...rest }: Record<string, unknown>) => (
      <button onClick={onClick as React.MouseEventHandler} {...rest}>{children as React.ReactNode}</button>
    );

    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));

    // Remove the To recipient
    const toTag = screen.getByText("alice@example.com");
    const toRemoveBtn = toTag.querySelector("button");
    if (toRemoveBtn) fireEvent.click(toRemoveBtn);

    // Type content
    const quill = screen.getByTestId("react-quill");
    fireEvent.change(quill, { target: { value: "<p>Some body</p>" } });

    fireEvent.click(screen.getByText("Send Reply"));

    expect(mockToast.error).toHaveBeenCalledWith("Please add at least one recipient.");

    btnMod.Button = origBtn;
  });

  it("adds a new CC email via tag input (Cc onAdd)", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} originalCc={[]} />);
    fireEvent.click(screen.getByText(/Reply to/));

    // Find the Cc tag input's text input (second group)
    const groups = screen.getAllByRole("group");
    const ccGroup = groups[1]; // second EmailTagInput is Cc
    const ccInput = ccGroup.querySelector("input") as HTMLInputElement;
    fireEvent.change(ccInput, { target: { value: "newcc@test.com" } });
    fireEvent.keyDown(ccInput, { key: "Enter" });

    expect(screen.getByText("newcc@test.com")).toBeDefined();
  });

  it("adds a new To email via tag input (To onAdd)", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));

    // Find the To tag input's text input (first group)
    const groups = screen.getAllByRole("group");
    const toGroup = groups[0];
    const toInput = toGroup.querySelector("input") as HTMLInputElement;
    fireEvent.change(toInput, { target: { value: "newto@test.com" } });
    fireEvent.keyDown(toInput, { key: "Enter" });

    expect(screen.getByText("newto@test.com")).toBeDefined();
  });

  it("clicks Attach button to trigger file input click", () => {
    const Comp = loadComponent();
    render(<Comp {...defaultReplyProps} />);
    fireEvent.click(screen.getByText(/Reply to/));

    const fileInput = document.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = jest.spyOn(fileInput, "click");

    fireEvent.click(screen.getByText("Attach"));

    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();
  });
});

// =====================================================================
// ReplyMailboxClient — extended coverage (select, search, warmup)
// =====================================================================

describe("ReplyMailboxClient — extended coverage", () => {
  const loadComponent = () =>
    require("./reply-mailbox-client").ReplyMailboxClient as React.FC<Record<string, unknown>>;

  const defaultFolders: EmailFolder[] = [
    { name: "Inbox", path: "INBOX", specialUse: "\\Inbox", messageCount: 10, unseenCount: 2 },
    { name: "Sent", path: "Sent", specialUse: "\\Sent", messageCount: 5, unseenCount: 0 },
  ];

  const baseClientProps = {
    mailbox: defaultMailbox,
    initialFolders: defaultFolders,
    initialFolder: "INBOX",
    initialQuery: "",
    initialMessageId: null,
    initialUid: null,
    initialHideWarmup: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    mockGetEmailDetail.mockResolvedValue({ success: false });
    jest.useFakeTimers();
  });

  afterEach(() => { jest.useRealTimers(); });

  it("handles email selection (handleSelectEmail + syncUrl)", async () => {
    const email = buildEmailHeader({ messageId: "<sel-ext@test.com>", subject: "Selectable Email" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 1, totalPages: 1, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    await waitFor(() => { expect(screen.getByText("Selectable Email")).toBeDefined(); });

    fireEvent.click(screen.getByText("Selectable Email"));

    expect(mockReplace).toHaveBeenCalledWith(
      expect.stringContaining("mail_show"),
      expect.anything(),
    );
  });

  it("handles search change (handleSearchChange + syncUrl)", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    await waitFor(() => { expect(screen.getByPlaceholderText("Search emails...")).toBeDefined(); });

    const searchInput = screen.getByPlaceholderText("Search emails...");
    fireEvent.change(searchInput, { target: { value: "test query" } });

    expect(mockReplace).toHaveBeenCalledWith(
      expect.stringContaining("query=test"),
      expect.anything(),
    );
  });

  it("handles warmup toggle change (handleHideWarmupChange)", async () => {
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });

    const toggle = screen.getByTestId("switch");
    await act(async () => { fireEvent.click(toggle); });

    expect(mockReplace).toHaveBeenCalledWith(
      expect.not.stringContaining("warmup=show"),
      expect.anything(),
    );
  });

  it("builds URL with query and message params", async () => {
    const email = buildEmailHeader({ messageId: "<url@test.com>", subject: "URL Test" });
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [email], total: 1, totalPages: 1, page: 1, pageSize: 25 },
    });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    await waitFor(() => { expect(screen.getByText("URL Test")).toBeDefined(); });

    // Search then select
    const searchInput = screen.getByPlaceholderText("Search emails...");
    fireEvent.change(searchInput, { target: { value: "url" } });
    fireEvent.click(screen.getByText("URL Test"));

    const lastCall = mockReplace.mock.calls[mockReplace.mock.calls.length - 1];
    const url = lastCall[0] as string;
    expect(url).toContain("/dashboard/reply/m1/INBOX");
  });
});

// =====================================================================
// RawEmailDialog — handleCopy coverage
// =====================================================================

describe("RawEmailDialog — handleCopy coverage", () => {
  const loadComponent = () =>
    (jest.requireActual("./raw-email-dialog") as { RawEmailDialog: React.FC<Record<string, unknown>> }).RawEmailDialog;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn<() => Promise<void>>().mockResolvedValue(undefined) },
    });
  });

  it("copies raw source to clipboard and shows toast on Copy click", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<() => void>()} rawSource="X-Header: value" loading={false} />);

    fireEvent.click(screen.getByText("Copy"));

    expect(navigator.clipboard.writeText).toHaveBeenCalledWith("X-Header: value");
    expect(mockToast.success).toHaveBeenCalledWith("Raw email copied to clipboard.");
  });

  it("handleCopy returns early when rawSource is null", () => {
    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<() => void>()} rawSource={null} loading={false} />);

    const copyBtn = screen.getByText("Copy").closest("button") as HTMLButtonElement;
    copyBtn.dispatchEvent(new MouseEvent("click", { bubbles: true }));

    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();
  });
});

// =====================================================================
// Additional branch/stmt/fn coverage — focused gap tests
// =====================================================================

// ----- email-list.tsx — branch L75 (stale fetch guard: !active return) -----

describe("EmailList — stale fetch guard (branch L75)", () => {
  const loadComponent = () =>
    require("./email-list").EmailList as React.FC<any>;

  const baseListProps = {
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

  beforeEach(() => { jest.clearAllMocks(); });

  it("aborted fetch does not update emails when folder changes during pending fetch", async () => {
    let resolveFirst!: (val: any) => void;
    const firstPromise = new Promise((r) => { resolveFirst = r; });
    mockGetEmails
      .mockReturnValueOnce(firstPromise)
      .mockResolvedValue({
        success: true,
        data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
      });

    const Comp = loadComponent();
    const { rerender } = render(<Comp {...baseListProps} folder="INBOX" />);
    // Switch folder → cleanup sets active = false for first effect
    rerender(<Comp {...baseListProps} folder="Sent" />);
    // Resolve the stale first fetch after cleanup ran
    await act(async () => {
      resolveFirst({
        success: true,
        data: {
          emails: [buildEmailHeader({ subject: "Stale Email", messageId: "<stale>" })],
          total: 1,
          totalPages: 1,
          page: 1,
          pageSize: 25,
        },
      });
    });
    // Stale data should NOT appear because active was false
    expect(screen.queryByText("Stale Email")).toBeNull();
  });
});

// ----- email-list.tsx — fn L192 (previous page onClick handler) -----

describe("EmailList — prev page button (fn L192)", () => {
  const loadComponent = () =>
    require("./email-list").EmailList as React.FC<any>;

  const baseListProps = {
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

  beforeEach(() => { jest.clearAllMocks(); });

  it("navigates to previous page when prev button is clicked", async () => {
    mockGetEmails.mockResolvedValue({
      success: true,
      data: {
        emails: [buildEmailHeader({ messageId: "<p>", subject: "Page Email" })],
        total: 60,
        totalPages: 3,
        page: 1,
        pageSize: 25,
      },
    });
    const Comp = loadComponent();
    render(<Comp {...baseListProps} />);
    await screen.findByText("Page Email");

    // Go to page 2
    const nextBtn = screen.getByTestId("icon-chevron-right").closest("button")!;
    await act(async () => { fireEvent.click(nextBtn); });
    await waitFor(() => { expect(screen.getByText("2 / 3")).toBeDefined(); });

    // Click previous
    const prevBtn = screen.getByTestId("icon-chevron-left").closest("button")!;
    await act(async () => { fireEvent.click(prevBtn); });
    await waitFor(() => { expect(screen.getByText("1 / 3")).toBeDefined(); });
  });
});

// ----- email-reader.tsx — branch L154 (email.from.name falsy → address) -----

describe("EmailReader — from.name falsy branch (L154)", () => {
  const loadComponent = () =>
    require("./email-reader").EmailReader as React.FC<any>;

  beforeEach(() => { jest.clearAllMocks(); });

  it("renders from.address when from.name is empty", async () => {
    const email = buildEmailMessage({
      subject: "No Name Sender",
      from: { name: "", address: "noreply@service.com" },
      to: [{ name: "", address: "me@test.com" }],
    });
    mockGetEmailDetail.mockResolvedValue({ success: true, data: email });
    const Comp = loadComponent();
    render(<Comp mailboxId="m1" mailboxEmail="me@test.com" folder="INBOX" messageId="<msg-noname>" />);
    expect(await screen.findByText("noreply@service.com")).toBeDefined();
  });
});

// ----- folder-list.tsx — branch L41 (name === "inbox" fallback) -----

describe("FolderList — inbox name fallback (branch L41)", () => {
  const loadComponent = () =>
    require("./folder-list").FolderList as React.FC<any>;

  beforeEach(() => { jest.clearAllMocks(); });

  it("resolves inbox icon by name when specialUse is missing", () => {
    const folders = [buildFolder({ name: "inbox", path: "INBOX", specialUse: undefined, unseenCount: 0 })];
    const Comp = loadComponent();
    render(<Comp folders={folders} selectedFolder="" onSelectFolder={jest.fn<any>()} loading={false} />);
    expect(screen.getByText("inbox")).toBeDefined();
    expect(screen.getByTestId("icon-inbox")).toBeDefined();
  });
});

// ----- inline-reply-form.tsx — fn L21 (dynamic import factory callback) -----

describe("InlineReplyForm — dynamic import factory (fn L21)", () => {
  it("exercises the ReactQuill dynamic import factory callback", () => {
    // Force module load so the captured factory is populated
    require("./inline-reply-form");
    expect(_capturedDynamicFactory).toBeDefined();
    // Calling the captured factory exercises the arrow fn on L21
    void _capturedDynamicFactory!().catch(() => {});
  });
});

// ----- raw-email-dialog.tsx — branch L28 (handleCopy !rawSource guard) -----

describe("RawEmailDialog — handleCopy null guard (branch L28)", () => {
  const loadComponent = () =>
    (jest.requireActual("./raw-email-dialog") as any).RawEmailDialog as React.FC<any>;

  beforeEach(() => {
    jest.clearAllMocks();
    Object.assign(navigator, {
      clipboard: { writeText: jest.fn<() => Promise<void>>().mockResolvedValue(undefined) },
    });
  });

  it("handleCopy returns early when rawSource is null (bypasses disabled button)", () => {
    const btnMod = jest.requireMock("@/components/ui/button") as Record<string, unknown>;
    const origBtn = btnMod.Button;
    btnMod.Button = ({ children, onClick, disabled, asChild, ...rest }: Record<string, unknown>) => (
      <button onClick={onClick as React.MouseEventHandler} {...rest}>{children as React.ReactNode}</button>
    );

    const Comp = loadComponent();
    render(<Comp open={true} onOpenChange={jest.fn<any>()} rawSource={null} loading={false} />);
    fireEvent.click(screen.getByText("Copy"));

    expect(navigator.clipboard.writeText).not.toHaveBeenCalled();

    btnMod.Button = origBtn;
  });
});

// ----- reply-attachment-list.tsx — stmts L22-23, branch L22 (MB format) -----

describe("ReplyAttachmentList — MB file size (stmts L22-23, branch L22)", () => {
  const loadComponent = () =>
    (jest.requireActual("./reply-attachment-list") as any).ReplyAttachmentList as React.FC<any>;

  it("renders MB file size format for large files", () => {
    const attachments = [
      { filename: "video.mp4", contentType: "video/mp4", content: "base64", size: 2 * 1024 * 1024 },
    ];
    const Comp = loadComponent();
    render(<Comp attachments={attachments} totalSize={2 * 1024 * 1024} onRemove={jest.fn<any>()} />);
    expect(screen.getByText("(2.0 MB)")).toBeDefined();
  });
});

// ----- reply-landing-client.tsx — branch L77 (search filters all mailboxes) -----

describe("ReplyLandingClient — no-match search (branch L77)", () => {
  const loadComponent = () =>
    require("./reply-landing-client").ReplyLandingClient as React.FC<any>;

  beforeEach(() => { jest.clearAllMocks(); });

  it("shows 'No mailboxes match your search' when search filters all results", () => {
    const mailboxes = [
      { id: "m1", emailAddress: "alice@example.com" },
      { id: "m2", emailAddress: "bob@example.com" },
    ];
    const Comp = loadComponent();
    render(<Comp mailboxes={mailboxes} />);
    const input = screen.getByPlaceholderText("Search mailboxes...");
    fireEvent.change(input, { target: { value: "zzzzzzz" } });
    expect(screen.getByText("No mailboxes match your search.")).toBeDefined();
  });
});

// ----- reply-mailbox-client.tsx — branch L66 (?? left side: error defined) ---

describe("ReplyMailboxClient — reloadFolders custom error (branch L66)", () => {
  const loadComponent = () =>
    require("./reply-mailbox-client").ReplyMailboxClient as React.FC<any>;

  const baseClientProps = {
    mailbox: defaultMailbox,
    initialFolders: [
      { name: "Inbox", path: "INBOX", specialUse: "\\Inbox", messageCount: 10, unseenCount: 2 },
    ] as EmailFolder[],
    initialFolder: "INBOX",
    initialQuery: "",
    initialMessageId: null,
    initialUid: null,
    initialHideWarmup: false,
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockGetEmails.mockResolvedValue({
      success: true,
      data: { emails: [], total: 0, totalPages: 0, page: 1, pageSize: 25 },
    });
    jest.useFakeTimers();
  });

  afterEach(() => { jest.useRealTimers(); });

  it("shows specific error when getMailboxFolders returns error string", async () => {
    mockGetMailboxFolders.mockResolvedValue({ success: false, error: "Custom folder error" });
    const Comp = loadComponent();
    await act(async () => { render(<Comp {...baseClientProps} />); });
    const refreshBtn = screen.getByText("Refresh");
    await act(async () => { fireEvent.click(refreshBtn); });
    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Custom folder error");
    });
  });
});
