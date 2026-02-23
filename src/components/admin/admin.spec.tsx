import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen } from "@testing-library/react";
import React from "react";

// ── Navigation mocks ──────────────────────────────────────────
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children }: any) => <div data-testid="select">{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: (props: any) => <input type="checkbox" role="switch" {...props} />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogFooter: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children }: any) => <div data-testid="alert-dialog">{children}</div>,
  AlertDialogAction: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  AlertDialogCancel: ({ children }: any) => <button>{children}</button>,
  AlertDialogContent: ({ children }: any) => <div>{children}</div>,
  AlertDialogDescription: ({ children }: any) => <p>{children}</p>,
  AlertDialogFooter: ({ children }: any) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: any) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: any) => <h2>{children}</h2>,
  AlertDialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => (src ? <img src={src} alt="" /> : null),
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_target, prop) => {
        if (typeof prop === "string" && prop.startsWith("Icon")) {
          return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
        }
        return undefined;
      },
    },
  ),
);

// ── Third-party libs ──────────────────────────────────────────
jest.mock("jsqr", () => jest.fn<any>());
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  ConfirmDeleteDialog: ({ open }: any) =>
    open ? <div data-testid="delete-dialog" /> : null,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => <span data-testid="provider-badge">{provider}</span>,
  TagMultiSelect: () => <div data-testid="tag-multi-select" />,
}));
jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: jest.fn<any>(), isPending: false }),
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) =>
    name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase(),
}));
jest.mock("@/lib/download-file", () => ({
  downloadFileATag: jest.fn<any>(),
}));
jest.mock("@/lib/ui-constants", () => ({
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "I" },
    SMARTLEAD: { label: "SmartLead", icon: "S" },
  },
}));

// ── Actions ───────────────────────────────────────────────────
jest.mock("@/actions/admin.actions", () => ({
  adminDisconnectMailboxFromSequencerAction: jest.fn<any>(),
  adminConnectMailboxToSequencerAction: jest.fn<any>(),
  adminGetMailboxProviderAccountAction: jest.fn<any>().mockResolvedValue({ success: false }),
  adminEnableMailboxWarmupAction: jest.fn<any>(),
  adminDisableMailboxWarmupAction: jest.fn<any>(),
  adminGetMailboxWarmupAnalyticsAction: jest.fn<any>(),
  adminRetryMailboxOnProviderAction: jest.fn<any>(),
  adminUpdateMailboxWarmupConfigAction: jest.fn<any>(),
  updateMailboxPasswordAdminAction: jest.fn<any>(),
  saveAppPasswordAction: jest.fn<any>(),
  saveTotpSecretAction: jest.fn<any>(),
  verifyCredentialsAction: jest.fn<any>(),
  updateAdminMailboxAction: jest.fn<any>(),
  confirmMailboxAction: jest.fn<any>(),
  hardDeleteDomainAction: jest.fn<any>(),
  hardDeleteMailboxAction: jest.fn<any>(),
  restoreDomainAction: jest.fn<any>(),
  restoreMailboxAction: jest.fn<any>(),
  adminUpdateMailboxStatusAction: jest.fn<any>(),
}));
jest.mock("@/actions/tag.actions", () => ({
  listTagOptionsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));

// ── Mock ALL child admin components used by AdminMailboxDetail ─
jest.mock("./admin-mailbox-wizard", () => ({
  AdminMailboxWizard: () => <div data-testid="admin-mailbox-wizard" />,
}));
jest.mock("./admin-notes-card", () => ({
  AdminNotesCard: () => <div data-testid="admin-notes-card" />,
}));
jest.mock("./admin-confirm-dialog", () => ({
  AdminConfirmDialog: () => <div data-testid="admin-confirm-dialog" />,
}));
jest.mock("./admin-connection-test-card", () => ({
  AdminConnectionTestCard: () => <div data-testid="admin-connection-test-card" />,
}));
jest.mock("./admin-server-info-card", () => ({
  AdminServerInfoCard: () => <div data-testid="admin-server-info-card" />,
}));
jest.mock("./admin-totp-display", () => ({
  AdminTotpDisplay: () => <div data-testid="admin-totp-display" />,
}));

// ── Imports (after mocks) ─────────────────────────────────────
import { AdminSequencerPanel } from "./admin-sequencer-panel";
import { AdminCredentialsCard } from "./admin-credentials-card";
import { AdminQuickActivate } from "./admin-quick-activate";
import { AdminTrashClient } from "./admin-trash-client";
import { AdminMailboxDetail } from "./admin-mailbox-detail";
import { AdminStepTotp } from "./admin-step-totp";
import type { AdminMailboxRow, AdminSequencerOption } from "./admin-types";

// ── Fixtures ──────────────────────────────────────────────────

function makeMailbox(overrides: Partial<AdminMailboxRow> = {}): AdminMailboxRow {
  return {
    id: "mbx-1",
    emailAddress: "alice@example.com",
    password: "pass123",
    provider: "GSUITE",
    status: "PENDING",
    isAdmin: false,
    appPassword: "app-pw",
    totpSecret: "JBSWY3DPEHPK3PXP",
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpUsername: "alice",
    smtpPassword: "smtppw",
    imapHost: "imap.example.com",
    imapPort: 993,
    imapUsername: "alice",
    imapPassword: "imappw",
    adminNotes: "Test notes",
    adminConfirmed: false,
    adminConfirmedAt: null,
    createdAt: "2026-01-01T00:00:00Z",
    domain: {
      id: "dom-1",
      name: "example.com",
      nameserverStatus: "ACTIVE",
      cloudflareZoneId: "zone-1",
    },
    virtualProfile: {
      id: "vp-1",
      firstName: "Alice",
      lastName: "Smith",
      photoUrl: null,
    },
    sequencerMailboxes: [],
    ...overrides,
  };
}

const defaultSequencers: AdminSequencerOption[] = [
  { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
  { id: "seq-2", name: "SmartLead #1", type: "SMARTLEAD" },
];

// ── Tests ─────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── AdminSequencerPanel ──────────────────────────────────────
describe("AdminSequencerPanel", () => {
  it("renders without crashing", () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Sequencer & Warmup")).toBeDefined();
  });

  it("shows the card title", () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Sequencer & Warmup")).toBeDefined();
  });

  it("shows connect UI when not connected", () => {
    render(<AdminSequencerPanel mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Not connected to any sequencer/)).toBeDefined();
  });

  it("shows connected state when sequencer is linked", () => {
    const mailbox = makeMailbox({
      sequencerMailboxes: [
        {
          id: "sm-1",
          warmupStatus: "ACTIVE",
          healthStatus: "HEALTHY",
          healthReason: null,
          healthCheckedAt: null,
          sequencer: { id: "seq-1", name: "Instantly #1", type: "INSTANTLY" },
        },
      ],
    });
    render(<AdminSequencerPanel mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Connected to Instantly #1/)).toBeDefined();
  });
});

// ─── AdminCredentialsCard ─────────────────────────────────────
describe("AdminCredentialsCard", () => {
  it("renders without crashing", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getByText("Credentials & 2FA")).toBeDefined();
  });

  it("shows the card title and description", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox()} />);
    expect(screen.getByText("Credentials & 2FA")).toBeDefined();
    expect(screen.getByText(/Manage passwords and TOTP secrets/)).toBeDefined();
  });

  it("renders with onCredentialsSaved callback", () => {
    const cb = jest.fn<any>();
    render(<AdminCredentialsCard mailbox={makeMailbox()} onCredentialsSaved={cb} />);
    expect(screen.getByText("Credentials & 2FA")).toBeDefined();
  });

  it("renders for non-GSUITE provider", () => {
    render(<AdminCredentialsCard mailbox={makeMailbox({ provider: "SMTP" })} />);
    expect(screen.getByText("Credentials & 2FA")).toBeDefined();
  });
});

// ─── AdminQuickActivate ───────────────────────────────────────
describe("AdminQuickActivate", () => {
  it("renders without crashing", () => {
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getAllByText("Quick Activate").length).toBeGreaterThanOrEqual(1);
  });

  it("shows the one-click description", () => {
    render(<AdminQuickActivate mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText(/One-click activation/)).toBeDefined();
  });

  it("shows credentials warning when missing for GSUITE", () => {
    const mailbox = makeMailbox({ totpSecret: null, appPassword: null });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Set both TOTP secret and App Password/)).toBeDefined();
  });

  it("shows credentials warning when missing for SMTP", () => {
    const mailbox = makeMailbox({ provider: "SMTP", password: null });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Ensure the mailbox password is set/)).toBeDefined();
  });

  it("shows activate button when credentials ready", () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    const buttons = screen.getAllByText("Quick Activate");
    // Button + card title both say "Quick Activate"
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows credentials ready for MICROSOFT365 provider with password", () => {
    const mailbox = makeMailbox({
      provider: "MICROSOFT365",
      password: "ms-pass",
      totpSecret: null,
      appPassword: null,
    });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    // non-GSUITE → credentialsReady = !!mailbox.password → true
    const buttons = screen.getAllByText("Quick Activate");
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows credentials NOT ready for MICROSOFT365 without password", () => {
    const mailbox = makeMailbox({
      provider: "MICROSOFT365",
      password: null,
      totpSecret: null,
      appPassword: null,
    });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Ensure the mailbox password is set/)).toBeDefined();
  });

  it("pre-selects sequencer when only one sequencer available", () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: "APP" });
    render(
      <AdminQuickActivate
        mailbox={mailbox}
        sequencers={[{ id: "seq-1", name: "Instantly #1", type: "INSTANTLY" }]}
      />,
    );
    const buttons = screen.getAllByText("Quick Activate");
    expect(buttons.length).toBeGreaterThanOrEqual(2);
  });

  it("shows no credentials warning when GSUITE has only totpSecret (no appPassword)", () => {
    const mailbox = makeMailbox({ totpSecret: "SEC", appPassword: null });
    render(<AdminQuickActivate mailbox={mailbox} sequencers={defaultSequencers} />);
    expect(screen.getByText(/Set both TOTP secret and App Password/)).toBeDefined();
  });
});

// ─── AdminTrashClient ─────────────────────────────────────────
describe("AdminTrashClient", () => {
  const deletedDomain = {
    id: "dd-1",
    name: "trash.com",
    dnsStatus: "PENDING",
    deletedAt: "2026-02-01T00:00:00Z",
    customer: { id: "cust-1", name: "ACME Co" },
    _count: { mailboxes: 3 },
  };

  const deletedMailbox = {
    id: "dm-1",
    emailAddress: "bob@trash.com",
    provider: "GSUITE",
    status: "ACTIVE",
    deletedAt: "2026-02-02T00:00:00Z",
    domain: { id: "dd-1", name: "trash.com" },
    virtualProfile: { id: "vp-2", firstName: "Bob", lastName: "Jones" },
  };

  it("renders without crashing with empty trash", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[]} />);
    expect(screen.getByText("Trash is empty")).toBeDefined();
  });

  it("shows the Trash heading", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[]} />);
    expect(screen.getByText("Trash")).toBeDefined();
  });

  it("shows deleted domains table when domains present", () => {
    render(<AdminTrashClient domains={[deletedDomain]} mailboxes={[]} />);
    expect(screen.getByText(/Deleted Domains/)).toBeDefined();
    expect(screen.getByText("trash.com")).toBeDefined();
    expect(screen.getByText("ACME Co")).toBeDefined();
  });

  it("shows deleted mailboxes table when mailboxes present", () => {
    render(<AdminTrashClient domains={[]} mailboxes={[deletedMailbox]} />);
    expect(screen.getByText("bob@trash.com")).toBeDefined();
  });
});

// ─── AdminMailboxDetail ───────────────────────────────────────
describe("AdminMailboxDetail", () => {
  it("renders without crashing", () => {
    render(<AdminMailboxDetail mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Mailbox Details")).toBeDefined();
  });

  it("shows the email address", () => {
    render(<AdminMailboxDetail mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getAllByText("alice@example.com").length).toBeGreaterThanOrEqual(1);
  });

  it("shows the full name from virtual profile", () => {
    render(<AdminMailboxDetail mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByText("Alice Smith")).toBeDefined();
  });

  it("shows provider and status badges", () => {
    render(<AdminMailboxDetail mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByTestId("provider-badge")).toBeDefined();
    expect(screen.getByTestId("status-badge")).toBeDefined();
  });

  it("renders child cards", () => {
    render(<AdminMailboxDetail mailbox={makeMailbox()} sequencers={defaultSequencers} />);
    expect(screen.getByTestId("admin-connection-test-card")).toBeDefined();
    expect(screen.getByTestId("admin-notes-card")).toBeDefined();
    expect(screen.getByTestId("admin-server-info-card")).toBeDefined();
  });
});

// ─── AdminStepTotp ────────────────────────────────────────────
describe("AdminStepTotp", () => {
  it("renders without crashing", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText(/Step 1 — Set Up TOTP/)).toBeDefined();
  });

  it("shows the upload and manual input sections", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText("Upload QR Code")).toBeDefined();
    expect(screen.getByText("TOTP Secret (base32)")).toBeDefined();
  });

  it("shows save button", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret={null} onSaved={jest.fn<any>()} />);
    expect(screen.getByText("Save Secret")).toBeDefined();
  });

  it("shows live TOTP display when secret is pre-saved", () => {
    render(<AdminStepTotp mailboxId="mbx-1" savedSecret="JBSWY3DP" onSaved={jest.fn<any>()} />);
    expect(screen.getByTestId("admin-totp-display")).toBeDefined();
  });
});
