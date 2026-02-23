import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { EmailFolder, EmailHeader, EmailMessage } from "@/types/reply.types";

// ─── Mocks ──────────────────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => <button onClick={onClick} disabled={disabled} {...props}>{children}</button>,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/skeleton", () => ({
  Skeleton: ({ className }: any) => <div data-testid="skeleton" className={className} />,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));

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
}));

jest.mock("sonner", () => ({
  toast: { error: jest.fn<any>(), success: jest.fn<any>() },
}));

const mockGetEmailDetail = jest.fn<any>();
jest.mock("@/actions/reply.actions", () => ({
  getEmailDetail: (...args: unknown[]) => mockGetEmailDetail(...args),
}));

const mockGetRawEmailSource = jest.fn<any>();
jest.mock("@/actions/reply-mail.actions", () => ({
  getRawEmailSource: (...args: unknown[]) => mockGetRawEmailSource(...args),
}));

jest.mock("./inline-reply-form", () => ({
  InlineReplyForm: () => <div data-testid="inline-reply-form" />,
}));
jest.mock("./raw-email-dialog", () => ({
  RawEmailDialog: ({ open }: any) => open ? <div data-testid="raw-email-dialog" /> : null,
}));
jest.mock("./reply-layout-skeleton", () => ({
  ReplyLayoutSkeleton: () => <div data-testid="reply-layout-skeleton" />,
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
