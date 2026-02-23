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
jest.mock("@/components/ui/progress", () => ({
  Progress: ({ value }: any) => <div data-testid="progress" data-value={value} />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children, ...props }: any) => <td {...props}>{children}</td>,
  TableHead: ({ children, ...props }: any) => <th {...props}>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children, ...props }: any) => <tr {...props}>{children}</tr>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: ({ src }: any) => <img src={src} alt="" />,
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconWorldWww: () => <svg data-testid="icon-world-www" />,
  IconRefresh: () => <svg data-testid="icon-refresh" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconShieldCheck: () => <svg data-testid="icon-shield-check" />,
  IconPlayerPlay: () => <svg data-testid="icon-player-play" />,
  IconArrowLeft: () => <svg data-testid="icon-arrow-left" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconEyeOff: () => <svg data-testid="icon-eye-off" />,
  IconCopy: () => <svg data-testid="icon-copy" />,
  IconCircleCheck: () => <svg data-testid="icon-circle-check" />,
  IconCircleX: () => <svg data-testid="icon-circle-x" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconArrowRight: () => <svg data-testid="icon-arrow-right" />,
  IconServer: () => <svg data-testid="icon-server" />,
}));

// ── Shared components ─────────────────────────────────────────
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button onClick={onConfirm}>Confirm</button>
      </div>
    ) : null,
  Pagination: ({ page }: any) => <div data-testid="pagination">{page}</div>,
  StatusBadge: ({ status }: any) => <span data-testid="status-badge">{status}</span>,
  ProviderBadge: ({ provider }: any) => (
    <span data-testid="provider-badge">{provider}</span>
  ),
}));

// ── Hooks / Libs ──────────────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: jest.fn<any>(), isPending: false }),
}));
jest.mock("sonner", () => ({ toast: { success: jest.fn<any>(), error: jest.fn<any>() } }));

jest.mock("@/lib/ui-constants", () => ({
  DNS_STATUS_VARIANT: { VERIFIED: "default", PENDING: "secondary", FAILED: "destructive" },
  WARMUP_STATUS_CONFIG: {
    ENABLED: { label: "Enabled", bg: "" },
    DISABLED: { label: "Disabled", bg: "" },
  },
  SEQUENCER_TYPE_CONFIG: {
    INSTANTLY: { label: "Instantly", icon: "⚡" },
    SMARTLEAD: { label: "Smartlead", icon: "🧠" },
  },
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ── Actions ───────────────────────────────────────────────────
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>(),
  verifyDomainDnsAction: jest.fn<any>(),
  getVerifiableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
  getResumableDomainsAction: jest.fn<any>().mockResolvedValue({ success: true, data: [] }),
}));
jest.mock("@/actions/domain-onboarding.actions", () => ({
  onboardingStartAction: jest.fn<any>(),
  onboardingGetNameserversAction: jest.fn<any>(),
  onboardingCheckNameserversAction: jest.fn<any>(),
  onboardingFinalizeAction: jest.fn<any>(),
  onboardingAutoUpdateNameserversAction: jest.fn<any>(),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: jest.fn<any>(),
}));

// ── Child components ──────────────────────────────────────────
jest.mock("./domain-filter-bar", () => ({
  DomainFilterBar: () => <div data-testid="domain-filter-bar" />,
}));
jest.mock("./domain-search-bar", () => ({
  DomainSearchBar: () => <div data-testid="domain-search-bar" />,
}));
jest.mock("./domain-customer-combobox", () => ({
  DomainCustomerCombobox: () => <div data-testid="domain-customer-combobox" />,
}));
jest.mock("./domain-table", () => ({
  DomainTable: () => <div data-testid="domain-table" />,
}));
jest.mock("./domain-bulk-verify-dialog", () => ({
  DomainBulkVerifyDialog: () => <div data-testid="bulk-verify-dialog" />,
}));
jest.mock("./domain-bulk-resume-dialog", () => ({
  DomainBulkResumeDialog: () => <div data-testid="bulk-resume-dialog" />,
}));
jest.mock("@/components/domains/dns-records-card", () => ({
  DnsRecordsCard: () => <div data-testid="dns-records-card" />,
}));
// Mock the wizard when used as child in DomainListClient
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) =>
    open ? <div data-testid="onboarding-wizard" /> : null,
}));

// ── Import components under test ──────────────────────────────
import { DomainListClient } from "./domain-list-client";
import { DomainDetailClient } from "./domain-detail-client";

// For DomainOnboardingWizard we need the REAL module, so import via requireActual
const { DomainOnboardingWizard: RealDomainOnboardingWizard } =
  jest.requireActual("./domain-onboarding-wizard") as any;

// ── Helpers ───────────────────────────────────────────────────

function makeDomainRow(overrides: Record<string, unknown> = {}) {
  return {
    id: "dom-1",
    name: "example.com",
    customerId: "cust-1",
    dnsStatus: "VERIFIED",
    nameserverStatus: "ACTIVE",
    assignedNameservers: ["ns1.example.com", "ns2.example.com"],
    spfConfigured: true,
    dkimConfigured: true,
    dmarcConfigured: false,
    cloudflareZoneId: null,
    createdAt: "2025-01-01T00:00:00.000Z",
    customer: { id: "cust-1", name: "Acme Inc" },
    _count: { mailboxes: 3 },
    ...overrides,
  };
}

function makeDomain(overrides: Record<string, unknown> = {}) {
  return {
    id: "dom-1",
    name: "example.com",
    customerId: "cust-1",
    dnsStatus: "VERIFIED",
    spfConfigured: true,
    dkimConfigured: true,
    dmarcConfigured: false,
    cloudflareZoneId: null,
    createdAt: "2025-01-01T00:00:00.000Z",
    customer: { id: "cust-1", name: "Acme Inc" },
    mailboxes: [],
    ...overrides,
  };
}

const defaultListProps = {
  domains: [makeDomainRow()],
  total: 1,
  page: 1,
  pageSize: 25,
  nsStatusCounts: { ACTIVE: 1 } as Record<string, number>,
  dnsStatusCounts: { VERIFIED: 1 } as Record<string, number>,
  filters: { nsStatuses: [] as readonly string[], dnsStatuses: [] as readonly string[], search: "", customerId: "" },
  customers: [{ id: "cust-1", name: "Acme Inc" }],
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DomainListClient
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("DomainListClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<DomainListClient {...defaultListProps} />);
    expect(screen.getByText("Domains")).toBeDefined();
  });

  it("shows the Domains heading and description", () => {
    render(<DomainListClient {...defaultListProps} />);
    expect(screen.getByText("Domains")).toBeDefined();
    expect(screen.getByText(/Manage domains and DNS verification/)).toBeDefined();
  });

  it("shows the total count in description", () => {
    render(<DomainListClient {...defaultListProps} />);
    expect(screen.getByText("1 total")).toBeDefined();
  });

  it("shows Onboard Domain button", () => {
    render(<DomainListClient {...defaultListProps} />);
    expect(screen.getByText("Onboard Domain")).toBeDefined();
  });

  it("renders domain table when domains exist", () => {
    render(<DomainListClient {...defaultListProps} />);
    expect(screen.getByTestId("domain-table")).toBeDefined();
  });

  it("shows empty state when no domains and no filters", () => {
    render(
      <DomainListClient
        {...defaultListProps}
        domains={[]}
        total={0}
        nsStatusCounts={{}}
        dnsStatusCounts={{}}
      />,
    );
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No domains yet")).toBeDefined();
  });

  it("shows 'no results' empty state when filters active but no matches", () => {
    render(
      <DomainListClient
        {...defaultListProps}
        domains={[]}
        total={0}
        nsStatusCounts={{ ACTIVE: 5 }}
        dnsStatusCounts={{ VERIFIED: 5 }}
        filters={{ nsStatuses: [], dnsStatuses: [], search: "nonexistent", customerId: "" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeDefined();
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DomainDetailClient
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("DomainDetailClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("example.com")).toBeDefined();
  });

  it("shows the domain name as heading", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("example.com")).toBeDefined();
  });

  it("shows the owner customer name", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("Acme Inc")).toBeDefined();
  });

  it("shows DNS Verification card with status badge", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("DNS Verification")).toBeDefined();
    expect(screen.getByText("VERIFIED")).toBeDefined();
  });

  it("shows DNS check items for SPF, DKIM, DMARC", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("SPF Record")).toBeDefined();
    expect(screen.getByText("DKIM Record")).toBeDefined();
    expect(screen.getByText("DMARC Record")).toBeDefined();
  });

  it("shows Mailboxes card with count", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("Mailboxes (0)")).toBeDefined();
  });

  it("shows empty mailbox message when no mailboxes", () => {
    render(<DomainDetailClient domain={makeDomain() as any} />);
    expect(screen.getByText("No mailboxes on this domain yet.")).toBeDefined();
  });

  it("renders mailbox rows when mailboxes exist", () => {
    const domain = makeDomain({
      mailboxes: [
        {
          id: "mb-1",
          emailAddress: "john@example.com",
          password: null,
          provider: "GSUITE",
          status: "ACTIVE",
          isAdmin: false,
          createdAt: "2025-01-01T00:00:00.000Z",
          virtualProfile: { id: "vp-1", firstName: "John", lastName: "Doe", photoUrl: null },
          sequencerMailboxes: [],
        },
      ],
    });
    render(<DomainDetailClient domain={domain as any} />);
    expect(screen.getByText("john@example.com")).toBeDefined();
    expect(screen.getByText("Mailboxes (1)")).toBeDefined();
  });
});

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// DomainOnboardingWizard
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

describe("DomainOnboardingWizard", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders without crashing when open", () => {
    render(
      <RealDomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "cust-1", name: "Acme Inc" }]}
      />,
    );
    expect(screen.getByText("Onboard Domain")).toBeDefined();
  });

  it("does not render when closed", () => {
    const { container } = render(
      <RealDomainOnboardingWizard
        open={false}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "cust-1", name: "Acme Inc" }]}
      />,
    );
    expect(container.querySelector("[data-testid='dialog']")).toBeNull();
  });

  it("shows step 1 label", () => {
    render(
      <RealDomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "cust-1", name: "Acme Inc" }]}
      />,
    );
    expect(screen.getByText(/Step 1 of 5/)).toBeDefined();
  });

  it("shows customer select and domain input on step 1", () => {
    render(
      <RealDomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "cust-1", name: "Acme Inc" }]}
      />,
    );
    expect(screen.getByText("Customer")).toBeDefined();
    expect(screen.getByText("Domain Name")).toBeDefined();
  });

  it("shows Next button on step 1", () => {
    render(
      <RealDomainOnboardingWizard
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "cust-1", name: "Acme Inc" }]}
      />,
    );
    expect(screen.getByText("Continue")).toBeDefined();
  });
});
