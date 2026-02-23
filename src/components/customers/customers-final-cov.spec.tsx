/**
 * Final coverage-gap tests for customer components.
 *
 * Covers:
 * - customer-list-client.tsx L90: domain validation debounce body (setTimeout callback)
 * - customer-list-client.tsx L99: domain invalid path + error fallback
 * - customer-list-client.tsx L119: search debounce pushParams
 * - customer-list-client.tsx L131/133: handleFiltersChange pushParams
 * - customer-list-client.tsx L139: pagination pushParams
 * - customer-detail-client.tsx L138: sequencerMailboxes ?? [] fallback
 * - customer-detail-client.tsx L228: primaryDomain ?? "" fallback
 * - customer-domains-card.tsx L87: DNS_STATUS_VARIANT[domain.dnsStatus] ?? "secondary" fallback
 */
import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

// ─── Navigation ─────────────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => mockSearchParams,
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => <a href={href} {...props}>{children}</a>,
}));

// ─── UI Mocks ───────────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant, ...props }: any) => (
    <span data-testid="badge" data-variant={variant} {...props}>{children}</span>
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
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => <div data-testid="dialog" data-open={String(open)}>{children}</div>,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/textarea", () => ({
  Textarea: (props: any) => <textarea {...props} />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => <div data-testid="select" data-value={value}>{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/avatar", () => ({
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img alt="" />,
}));

// ─── Icons ──────────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconCircleCheck: () => <svg data-testid="icon-check" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconArrowLeft: () => <svg />,
  IconWorldWww: () => <svg />,
}));

// ─── Hooks ──────────────────────────────────────────────────────────────────

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => ({
    execute: (fn: any) => { mockExecute(fn); if (onSuccess) onSuccess(); },
    isPending: false,
  }),
}));

// ─── Shared ─────────────────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header"><h1>{title}</h1><p>{description}</p>{children}</div>
  ),
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state"><p>{title}</p>{onAction && <button onClick={onAction}>{actionLabel}</button>}</div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>{children}</button>
  ),
  Pagination: ({ page, total, pageSize, onPageChange }: any) => (
    <div data-testid="pagination">
      Page {page}
      <button data-testid="pagination-next" onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  ImageUpload: () => <div data-testid="image-upload" />,
}));

// ─── Actions ────────────────────────────────────────────────────────────────

const mockValidateDomainExists = jest.fn<any>();
jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: jest.fn<any>(),
  deleteCustomerAction: jest.fn<any>(),
  updateCustomerAction: jest.fn<any>(),
}));
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: (...args: any[]) => mockValidateDomainExists(...args),
}));
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>(),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: jest.fn<any>(),
}));

// ─── Complex child mocks ───────────────────────────────────────────────────

jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open }: any) => open ? <div data-testid="domain-wizard" /> : null,
}));
jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: ({ open }: any) => open ? <div data-testid="create-profile-dialog" /> : null,
}));
jest.mock("@/components/mailboxes/mailbox-list-embedded", () => ({
  MailboxListEmbedded: () => <div data-testid="mailbox-list-embedded" />,
}));

// ─── UI Constants ───────────────────────────────────────────────────────────

jest.mock("@/lib/ui-constants", () => ({
  CUSTOMER_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "bg-green-100" },
    PAUSED: { label: "Paused", bg: "bg-yellow-100" },
    CHURNED: { label: "Churned", bg: "bg-red-100" },
  } as Record<string, { label: string; bg: string }>,
  CUSTOMER_STATUS_VALUES: ["ACTIVE", "PAUSED", "CHURNED"],
  CUSTOMER_STATUS_OPTIONS: [
    { value: "ACTIVE", label: "Active" },
    { value: "PAUSED", label: "Paused" },
    { value: "CHURNED", label: "Churned" },
  ],
  DNS_STATUS_VARIANT: { VERIFIED: "success", PENDING: "warning" } as Record<string, string>,
}));
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  getInitials: (name: string) => name.split(" ").map((n: string) => n[0]).join("").toUpperCase(),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

// ─── Imports ────────────────────────────────────────────────────────────────

import { CustomerListClient } from "./customer-list-client";
import { CustomerDetailClient } from "./customer-detail-client";
import { CustomerDomainsCard } from "./customer-domains-card";

// ─── Helpers ────────────────────────────────────────────────────────────────

function makeCustomerRow(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1", name: "Acme Corp", email: "info@acme.com", phone: null,
    primaryDomain: "acme.com", notes: null, status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00Z",
    _count: { domains: 0, virtualProfiles: 0 },
    domains: [],
    ...overrides,
  };
}

function makeCustomerDetail(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1", name: "Acme Corp", email: null, phone: null,
    primaryDomain: "acme.com", notes: "A note", status: "ACTIVE",
    createdAt: "2026-01-01", domains: [], virtualProfiles: [],
    ...overrides,
  };
}

function makeDomain(overrides: Partial<any> = {}): any {
  return {
    id: "dom-1", name: "acme.com", dnsStatus: "VERIFIED",
    spfConfigured: true, dkimConfigured: true, dmarcConfigured: true,
    _count: { mailboxes: 0 }, mailboxes: [], createdAt: "2026-01-01",
    ...overrides,
  };
}

const defaultListProps = {
  customers: [] as any[], total: 0, page: 1, pageSize: 20,
  statusCounts: { ACTIVE: 0 }, filters: { statuses: [] as string[], search: "" },
};

// ─── beforeEach / afterEach ─────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
});

afterEach(() => {
  jest.useRealTimers();
});

// ===========================================================================
// 1. CustomerListClient — domain validation debounce (L90) + invalid path (L99)
// ===========================================================================

describe("CustomerListClient — domain validation debounce", () => {
  it("calls validateDomainExistsAction after debounce and sets valid", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });

    // Dialog always renders due to mock, so domain input is always accessible
    render(<CustomerListClient {...defaultListProps} />);

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "test.com" } });

    // Before debounce fires, the loader icon should be visible
    expect(screen.getByTestId("icon-loader")).toBeInTheDocument();

    // Fast-forward debounce timer
    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(mockValidateDomainExists).toHaveBeenCalledWith("test.com");
  });

  it("sets invalid state when domain validation returns invalid", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: false } });

    render(<CustomerListClient {...defaultListProps} />);

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "invalid-domain.xyz" } });

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(screen.getByText("Domain not found.")).toBeInTheDocument();
  });

  it("uses error from result when domain validation fails with custom error", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: false, error: "DNS lookup failed" });

    render(<CustomerListClient {...defaultListProps} />);

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "broken.com" } });

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(screen.getByText("DNS lookup failed")).toBeInTheDocument();
  });

  it("falls back to 'Domain not found.' when result has no error string", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: false });

    render(<CustomerListClient {...defaultListProps} />);

    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "nope.com" } });

    await act(async () => {
      jest.advanceTimersByTime(600);
    });

    expect(screen.getByText("Domain not found.")).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. CustomerListClient — search debounce pushParams (L119)
// ===========================================================================

describe("CustomerListClient — search debounce", () => {
  it("calls pushParams after search debounce", async () => {
    jest.useFakeTimers();

    render(
      <CustomerListClient
        {...defaultListProps}
        customers={[makeCustomerRow()]}
        total={1}
        statusCounts={{ ACTIVE: 1 }}
      />,
    );

    // The search input has placeholder "Search customers..."
    const searchInput = screen.getByPlaceholderText("Search customers...");
    fireEvent.change(searchInput, { target: { value: "hello" } });

    // Advance debounce timer (300ms)
    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("search=hello"),
    );
  });

  it("clears search param when value is empty", async () => {
    jest.useFakeTimers();

    render(
      <CustomerListClient
        {...defaultListProps}
        customers={[makeCustomerRow()]}
        total={1}
        statusCounts={{ ACTIVE: 1 }}
        filters={{ statuses: [], search: "existing" }}
      />,
    );

    const searchInput = screen.getByPlaceholderText("Search customers...");
    fireEvent.change(searchInput, { target: { value: "" } });

    await act(async () => {
      jest.advanceTimersByTime(300);
    });

    // Should push without search param
    expect(mockPush).toHaveBeenCalled();
    const calledWith = mockPush.mock.calls[0][0] as string;
    expect(calledWith).not.toContain("search=");
  });
});

// ===========================================================================
// 3. CustomerListClient — handleFiltersChange pushParams (L131/133)
// ===========================================================================

describe("CustomerListClient — handleFiltersChange", () => {
  it("pushes status param when filters have statuses", () => {
    render(
      <CustomerListClient
        {...defaultListProps}
        customers={[makeCustomerRow()]}
        total={1}
        statusCounts={{ ACTIVE: 1, PAUSED: 0, CHURNED: 0 }}
      />,
    );

    // Click the "Active (1)" filter badge to toggle it on
    const activeFilter = screen.getByText("Active (1)");
    fireEvent.click(activeFilter);

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("status=ACTIVE"),
    );
  });

  it("removes status param when all filters cleared", () => {
    render(
      <CustomerListClient
        {...defaultListProps}
        customers={[makeCustomerRow()]}
        total={1}
        statusCounts={{ ACTIVE: 1, PAUSED: 0, CHURNED: 0 }}
        filters={{ statuses: ["ACTIVE"], search: "" }}
      />,
    );

    // Click "All" to clear filters
    const allFilter = screen.getByText("All (1)");
    fireEvent.click(allFilter);

    expect(mockPush).toHaveBeenCalled();
    const calledWith = mockPush.mock.calls[0][0] as string;
    expect(calledWith).not.toContain("status=");
  });
});

// ===========================================================================
// 4. CustomerListClient — pagination pushParams (L139)
// ===========================================================================

describe("CustomerListClient — pagination pushParams", () => {
  it("pushes page param on pagination next", () => {
    render(
      <CustomerListClient
        {...defaultListProps}
        customers={[makeCustomerRow()]}
        total={50}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1 }}
      />,
    );

    const nextBtn = screen.getByTestId("pagination-next");
    fireEvent.click(nextBtn);

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("page=2"),
    );
  });
});

// ===========================================================================
// 5. CustomerDetailClient — sequencerMailboxes ?? [] fallback (L138)
// ===========================================================================

describe("CustomerDetailClient — sequencerMailboxes fallback", () => {
  it("handles mailbox with undefined sequencerMailboxes without throwing", () => {
    const customer = makeCustomerDetail({
      domains: [
        makeDomain({
          _count: { mailboxes: 1 },
          mailboxes: [
            {
              id: "mb-1",
              emailAddress: "test@acme.com",
              password: null,
              provider: "GSUITE",
              status: "ACTIVE",
              isAdmin: false,
              domainId: "dom-1",
              virtualProfileId: "prof-1",
              virtualProfile: { firstName: "Jane", lastName: "Doe", photoUrl: null },
              sequencerMailboxes: undefined, // triggers ?? [] fallback
            },
          ],
        }),
      ],
    });

    // Should not throw — the ?? [] fallback handles undefined
    expect(() => render(<CustomerDetailClient customer={customer} />)).not.toThrow();
    // MailboxListEmbedded is mocked, so email won't appear; check the component rendered
    expect(screen.getByTestId("mailbox-list-embedded")).toBeInTheDocument();
  });

  it("handles mailbox with null sequencerMailboxes without throwing", () => {
    const customer = makeCustomerDetail({
      domains: [
        makeDomain({
          _count: { mailboxes: 1 },
          mailboxes: [
            {
              id: "mb-2",
              emailAddress: "null-seq@acme.com",
              password: null,
              provider: "GSUITE",
              status: "ACTIVE",
              isAdmin: false,
              domainId: "dom-1",
              virtualProfileId: "prof-1",
              virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: null },
              sequencerMailboxes: null, // triggers ?? [] fallback
            },
          ],
        }),
      ],
    });

    expect(() => render(<CustomerDetailClient customer={customer} />)).not.toThrow();
    expect(screen.getByTestId("mailbox-list-embedded")).toBeInTheDocument();
  });
});

// ===========================================================================
// 6. CustomerDetailClient — primaryDomain ?? "" fallback (L228)
// ===========================================================================

describe("CustomerDetailClient — primaryDomain fallback", () => {
  it("renders input with empty string when primaryDomain is null", () => {
    const customer = makeCustomerDetail({ primaryDomain: null });
    render(<CustomerDetailClient customer={customer} />);

    // The primaryDomain input should have empty default value
    const input = screen.getByPlaceholderText("e.g. example.com");
    expect(input).toHaveAttribute("value", "");
  });

  it("renders input with domain value when primaryDomain is defined", () => {
    const customer = makeCustomerDetail({ primaryDomain: "acme.com" });
    render(<CustomerDetailClient customer={customer} />);

    const input = screen.getByPlaceholderText("e.g. example.com");
    expect(input).toHaveAttribute("value", "acme.com");
  });
});

// ===========================================================================
// 7. CustomerDomainsCard — DNS_STATUS_VARIANT fallback (L87)
// ===========================================================================

describe("CustomerDomainsCard — DNS_STATUS_VARIANT fallback", () => {
  it("uses 'secondary' variant when dnsStatus is not in DNS_STATUS_VARIANT", () => {
    const domain = makeDomain({ dnsStatus: "UNKNOWN_STATUS" });
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[domain]} />);

    const badge = screen.getByText("UNKNOWN_STATUS");
    expect(badge).toBeInTheDocument();
    // The variant should be "secondary" (fallback)
    expect(badge.closest("[data-testid='badge']")).toHaveAttribute("data-variant", "secondary");
  });

  it("uses mapped variant when dnsStatus is in DNS_STATUS_VARIANT", () => {
    const domain = makeDomain({ dnsStatus: "VERIFIED" });
    render(<CustomerDomainsCard customerId="c1" customerName="Acme" domains={[domain]} />);

    const badge = screen.getByText("VERIFIED");
    expect(badge).toBeInTheDocument();
    expect(badge.closest("[data-testid='badge']")).toHaveAttribute("data-variant", "success");
  });
});
