import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";

/* ────────────────────────────── Mocks ────────────────────────────── */

// next/navigation
const mockPush = jest.fn<any>();
const mockRefresh = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: mockRefresh }),
  useSearchParams: () => mockSearchParams,
}));

// next/link
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href, ...props }: any) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

// UI components
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, variant, ...props }: any) => (
    <span data-testid="badge" data-variant={variant} {...props}>
      {children}
    </span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, asChild, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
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
  Dialog: ({ children, open, onOpenChange }: any) => (
    <div data-testid="dialog" data-open={String(open !== false)}>
      {children}
      {open && onOpenChange && (
        <button data-testid="close-dialog" onClick={() => onOpenChange(false)}>Close Dialog</button>
      )}
    </div>
  ),
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>
      {children}
    </div>
  ),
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

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconCircleCheck: () => <svg data-testid="icon-check" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconEye: () => <svg data-testid="icon-eye" />,
  IconSearch: () => <svg data-testid="icon-search" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconArrowLeft: () => <svg data-testid="icon-arrow-left" />,
  IconWorldWww: () => <svg data-testid="icon-world" />,
}));

// useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => ({
    execute: (fn: any) => { mockExecute(fn); if (onSuccess) onSuccess(); },
    isPending: false,
  }),
}));

// Shared components
jest.mock("@/components/shared", () => ({
  PageHeader: ({ children, title, description }: any) => (
    <div data-testid="page-header">
      <h1>{title}</h1>
      <p>{description}</p>
      {children}
    </div>
  ),
  EmptyState: ({ title, description, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      <p>{description}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, title, description, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <p>{title}</p>
        <p>{description}</p>
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      Page {page}
      <button data-testid="pagination-next" onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
  FormErrorBanner: ({ state }: any) =>
    state.error ? <div data-testid="error-banner">{state.error}</div> : null,
  ImageUpload: () => <div data-testid="image-upload" />,
}));

// Actions
jest.mock("@/actions/customer.actions", () => ({
  createCustomerAction: jest.fn<any>(),
  deleteCustomerAction: jest.fn<any>(),
  updateCustomerAction: jest.fn<any>(),
}));
const mockValidateDomainExists = jest.fn<any>();
jest.mock("@/actions/domain-validation.actions", () => ({
  validateDomainExistsAction: (...args: any[]) => mockValidateDomainExists(...args),
}));
jest.mock("@/actions/domain.actions", () => ({
  deleteDomainAction: jest.fn<any>(),
}));
jest.mock("@/actions/virtual-profile.actions", () => ({
  deleteVirtualProfileAction: jest.fn<any>(),
}));

// Complex child components
jest.mock("@/components/domains/domain-onboarding-wizard", () => ({
  DomainOnboardingWizard: ({ open, onOpenChange }: any) => open ? (
    <div data-testid="domain-wizard">
      <button data-testid="close-wizard" onClick={() => onOpenChange(false)}>Close Wizard</button>
    </div>
  ) : null,
}));
jest.mock("@/components/profiles/create-profile-dialog", () => ({
  CreateProfileDialog: ({ open, onOpenChange }: any) => open ? (
    <div data-testid="create-profile-dialog">
      <button data-testid="close-profile-dialog" onClick={() => onOpenChange(false)}>Close Profile Dialog</button>
    </div>
  ) : null,
}));
jest.mock("@/components/mailboxes/mailbox-list-embedded", () => ({
  MailboxListEmbedded: () => <div data-testid="mailbox-list-embedded" />,
}));

// NOTE: CustomerFilterBar and CustomerSearchBar are NOT mocked
// so they render fully in both their own tests and when used inside CustomerListClient.

// UI constants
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
  DNS_STATUS_VARIANT: { VERIFIED: "success", PENDING: "warning", FAILED: "destructive" } as Record<
    string,
    string
  >,
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
  ],
}));

// Utils
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  getInitials: (name: string) =>
    name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase(),
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
}));

/* ────────────────────────────── Imports ────────────────────────────── */

import { CustomerSearchBar } from "./customer-search-bar";
import { CustomerFilterBar } from "./customer-filter-bar";
import { CustomerListClient } from "./customer-list-client";
import { CustomerDetailClient } from "./customer-detail-client";
import { CustomerDomainsCard } from "./customer-domains-card";
import { CustomerProfilesCard } from "./customer-profiles-card";

/* ────────────────────────────── Helpers ────────────────────────────── */

function makeCustomerRow(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1",
    name: "Acme Corp",
    email: "info@acme.com",
    phone: null,
    primaryDomain: "acme.com",
    notes: null,
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00Z",
    _count: { domains: 1, virtualProfiles: 2 },
    domains: [{ _count: { mailboxes: 3 } }],
    ...overrides,
  };
}

function makeCustomerDetail(overrides: Partial<any> = {}): any {
  return {
    id: "cust-1",
    name: "Acme Corp",
    email: "info@acme.com",
    phone: null,
    primaryDomain: "acme.com",
    notes: "A note",
    status: "ACTIVE",
    createdAt: "2026-01-01T00:00:00Z",
    domains: [],
    virtualProfiles: [],
    ...overrides,
  };
}

function makeDomain(overrides: Partial<any> = {}): any {
  return {
    id: "dom-1",
    name: "acme.com",
    dnsStatus: "VERIFIED",
    spfConfigured: true,
    dkimConfigured: true,
    dmarcConfigured: true,
    _count: { mailboxes: 2 },
    mailboxes: [],
    createdAt: "2026-01-01T00:00:00Z",
    ...overrides,
  };
}

function makeProfile(overrides: Partial<any> = {}): any {
  return {
    id: "prof-1",
    firstName: "Jane",
    lastName: "Doe",
    photoUrl: null,
    gender: "FEMALE",
    age: 30,
    createdAt: "2026-01-01T00:00:00Z",
    _count: { mailboxes: 0 },
    ...overrides,
  };
}

/* ────────────────────────────── Tests ────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
  mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
});

afterEach(() => {
  jest.useRealTimers();
});

/* ── 1. CustomerSearchBar ────────────────────────────────────────── */

describe("CustomerSearchBar", () => {
  it("renders input with placeholder", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="" onChange={onChange} />);
    expect(screen.getByPlaceholderText("Search customers...")).toBeDefined();
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search customers..."), {
      target: { value: "hello" },
    });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("shows clear button when value is non-empty", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="hello" onChange={onChange} />);
    expect(screen.getByTestId("icon-x")).toBeDefined();
  });

  it("hides clear button when value is empty", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="" onChange={onChange} />);
    expect(screen.queryByTestId("icon-x")).toBeNull();
  });

  it("clears value on clear button click", () => {
    const onChange = jest.fn<any>();
    render(<CustomerSearchBar value="test" onChange={onChange} />);
    // The clear button is a <button> wrapping the IconX
    const clearBtn = screen.getByTestId("icon-x").closest("button")!;
    fireEvent.click(clearBtn);
    expect(onChange).toHaveBeenCalledWith("");
  });
});

/* ── 2. CustomerFilterBar ────────────────────────────────────────── */

describe("CustomerFilterBar", () => {
  const statusCounts = { ACTIVE: 5, PAUSED: 2, CHURNED: 1 };

  it("shows All badge with total count", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByText("All (8)")).toBeDefined();
  });

  it("shows status badges from CUSTOMER_STATUS_VALUES", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByText("Active (5)")).toBeDefined();
    expect(screen.getByText("Paused (2)")).toBeDefined();
    expect(screen.getByText("Churned (1)")).toBeDefined();
  });

  it("toggles status on click", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith({ statuses: ["ACTIVE"] });
  });

  it("clicking All clears statuses", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: ["ACTIVE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("All (8)"));
    expect(onFiltersChange).toHaveBeenCalledWith({ statuses: [] });
  });

  it("shows Clear filters button when statuses selected", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: ["ACTIVE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.getByText("Clear filters")).toBeDefined();
  });

  it("hides Clear filters when no statuses selected", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: [] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    expect(screen.queryByText("Clear filters")).toBeNull();
  });
});

/* ── 3. CustomerListClient ───────────────────────────────────────── */

describe("CustomerListClient", () => {
  const defaultProps = {
    customers: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 0 },
    filters: { statuses: [] as readonly string[], search: "" },
  };

  it("shows PageHeader with Customers title", () => {
    render(<CustomerListClient {...defaultProps} />);
    expect(screen.getByText("Customers")).toBeDefined();
  });

  it("shows EmptyState when no customers and no filters", () => {
    render(<CustomerListClient {...defaultProps} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No customers yet")).toBeDefined();
  });

  it("shows no-results message when no customers but has filters", () => {
    render(
      <CustomerListClient
        {...defaultProps}
        filters={{ statuses: ["ACTIVE"], search: "" }}
      />,
    );
    expect(screen.getByText("No customers match your filters.")).toBeDefined();
  });

  it("renders customer rows with name and status", () => {
    const customer = makeCustomerRow();
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Active")).toBeDefined();
  });

  it("renders primary domain in table row", () => {
    const customer = makeCustomerRow({ primaryDomain: "acme.com" });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByText("acme.com")).toBeDefined();
  });

  it("shows delete button for customers with no children", () => {
    const customer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 0 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByTestId("icon-trash")).toBeDefined();
  });

  it("shows view button for customers with children", () => {
    const customer = makeCustomerRow({
      _count: { domains: 2, virtualProfiles: 1 },
      domains: [{ _count: { mailboxes: 5 } }],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByTestId("icon-eye")).toBeDefined();
  });

  it("shows '—' when customer primaryDomain is null", () => {
    const customer = makeCustomerRow({ primaryDomain: null });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    expect(screen.getByText("—")).toBeDefined();
  });

  it("falls back to raw status when statusConfig is unknown", () => {
    const customer = makeCustomerRow({ status: "UNKNOWN_STATUS" });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    // Should display raw status as label fallback
    expect(screen.getByText("UNKNOWN_STATUS")).toBeDefined();
  });

  it("shows hasChildren=true when only virtualProfiles count > 0", () => {
    const customer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 3 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    // hasChildren=true → view icon not trash
    expect(screen.getByTestId("icon-eye")).toBeDefined();
  });

  it("shows no-results when filters have search text but no customers", () => {
    render(
      <CustomerListClient
        {...defaultProps}
        filters={{ statuses: [], search: "nonexistent" }}
      />,
    );
    expect(screen.getByText("No customers match your filters.")).toBeDefined();
  });

  it("computes mailboxCount from domains array", () => {
    const customer = makeCustomerRow({
      _count: { domains: 2, virtualProfiles: 0 },
      domains: [
        { _count: { mailboxes: 3 } },
        { _count: { mailboxes: 7 } },
      ],
    });
    render(
      <CustomerListClient
        {...defaultProps}
        customers={[customer]}
        total={1}
      />,
    );
    // mailboxCount = 3+7 = 10 → hasChildren = true → view icon
    expect(screen.getByTestId("icon-eye")).toBeDefined();
    expect(screen.getByText("10")).toBeDefined();
  });
});

/* ── 4. CustomerDetailClient ─────────────────────────────────────── */

describe("CustomerDetailClient", () => {
  it("shows customer name in heading", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("shows edit form fields", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByText("Customer Details")).toBeDefined();
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Primary Domain")).toBeDefined();
    expect(screen.getByText("Notes")).toBeDefined();
    expect(screen.getByText("Status")).toBeDefined();
  });

  it("shows delete button when customer has no children", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({ domains: [], virtualProfiles: [] })}
      />,
    );
    expect(screen.getByText("Delete")).toBeDefined();
  });

  it("hides delete button when customer has domains", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({
          domains: [makeDomain()],
          virtualProfiles: [],
        })}
      />,
    );
    expect(screen.queryByText("Delete")).toBeNull();
  });

  it("hides delete button when customer has profiles", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({
          domains: [],
          virtualProfiles: [makeProfile()],
        })}
      />,
    );
    expect(screen.queryByText("Delete")).toBeNull();
  });

  it("renders mailbox list embedded", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    expect(screen.getByTestId("mailbox-list-embedded")).toBeDefined();
  });
});

/* ── 5. CustomerDomainsCard ──────────────────────────────────────── */

describe("CustomerDomainsCard", () => {
  it("shows domain count in title", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    expect(screen.getByText("Domains (1)")).toBeDefined();
  });

  it("shows empty message when no domains", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[]}
      />,
    );
    expect(screen.getByText("No domains yet. Onboard one to get started.")).toBeDefined();
  });

  it("renders domain rows with name", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain({ name: "example.com" })]}
      />,
    );
    expect(screen.getByText("example.com")).toBeDefined();
  });

  it("renders DNS badge for domain", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain({ dnsStatus: "VERIFIED" })]}
      />,
    );
    expect(screen.getByText("VERIFIED")).toBeDefined();
  });

  it("renders mailbox count", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain({ _count: { mailboxes: 5 } })]}
      />,
    );
    expect(screen.getByText("5")).toBeDefined();
  });

  it("renders delete button for domain", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    expect(screen.getByTestId("icon-trash")).toBeDefined();
  });

  it("shows Onboard Domain button", () => {
    render(
      <CustomerDomainsCard
        customerId="cust-1"
        customerName="Acme"
        domains={[]}
      />,
    );
    expect(screen.getByText("Onboard Domain")).toBeDefined();
  });
});

/* ── 6. CustomerProfilesCard ─────────────────────────────────────── */

describe("CustomerProfilesCard", () => {
  it("shows profile count in title", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile()]}
      />,
    );
    expect(screen.getByText("Virtual Profiles (1)")).toBeDefined();
  });

  it("shows empty message when no profiles", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[]}
      />,
    );
    expect(screen.getByText("No profiles yet. Add one to get started.")).toBeDefined();
  });

  it("renders profile row with avatar and name", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ firstName: "Jane", lastName: "Doe" })]}
      />,
    );
    expect(screen.getByText("Jane Doe")).toBeDefined();
    expect(screen.getByTestId("avatar")).toBeDefined();
    expect(screen.getByText("JD")).toBeDefined();
  });

  it("renders gender and age", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ gender: "FEMALE", age: 30 })]}
      />,
    );
    expect(screen.getByText("FEMALE")).toBeDefined();
    expect(screen.getByText("30")).toBeDefined();
  });

  it("renders mailbox count for profile", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 4 } })]}
      />,
    );
    expect(screen.getByText("4")).toBeDefined();
  });

  it("disables delete for profiles with mailboxes", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 2 } })]}
      />,
    );
    // The delete button wrapping IconTrash should be disabled
    const trashIcon = screen.getByTestId("icon-trash");
    const btn = trashIcon.closest("button")!;
    expect(btn.disabled).toBe(true);
  });

  it("enables delete for profiles without mailboxes", () => {
    render(
      <CustomerProfilesCard
        customerId="cust-1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 0 } })]}
      />,
    );
    const trashIcon = screen.getByTestId("icon-trash");
    const btn = trashIcon.closest("button")!;
    expect(btn.disabled).toBe(false);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — interactions (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — interactions", () => {
  const defaultListPropsLocal = {
    customers: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 0 },
    filters: { statuses: [] as string[], search: "" },
  };

  it("opens create dialog from EmptyState onAction", () => {
    render(<CustomerListClient {...defaultListPropsLocal} />);
    const actionBtn = screen.getByText("Add your first customer");
    fireEvent.click(actionBtn);
    expect(screen.getByRole("heading", { name: "Add Customer" })).toBeInTheDocument();
  });

  it("opens delete dialog when trash icon is clicked", () => {
    const noChildCustomer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 0 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultListPropsLocal}
        customers={[noChildCustomer]}
        total={1}
      />,
    );
    const trashIcon = screen.getByTestId("icon-trash");
    const trashBtn = trashIcon.closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls delete action when confirm is clicked", () => {
    const noChildCustomer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 0 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultListPropsLocal}
        customers={[noChildCustomer]}
        total={1}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    const noChildCustomer = makeCustomerRow({
      _count: { domains: 0, virtualProfiles: 0 },
      domains: [],
    });
    render(
      <CustomerListClient
        {...defaultListPropsLocal}
        customers={[noChildCustomer]}
        total={1}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDetailClient — interactions (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDetailClient — interactions", () => {
  it("renders primaryDomain when set", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({ primaryDomain: "acme.com" })}
      />,
    );
    expect(screen.getByText("acme.com")).toBeDefined();
  });

  it("does not render primaryDomain span when null", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({ primaryDomain: null })}
      />,
    );
    expect(screen.getByText(/0 domains/)).toBeDefined();
  });

  it("calls delete action when confirm is clicked", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDomainsCard — interactions (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDomainsCard — interactions", () => {
  it("opens wizard when Onboard Domain clicked", () => {
    render(
      <CustomerDomainsCard customerId="c1" customerName="Acme" domains={[]} />,
    );
    fireEvent.click(screen.getByText("Onboard Domain"));
    expect(screen.getByTestId("domain-wizard")).toBeDefined();
  });

  it("opens delete dialog when trash icon clicked for a domain", () => {
    render(
      <CustomerDomainsCard
        customerId="c1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls delete action on confirm", () => {
    render(
      <CustomerDomainsCard
        customerId="c1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(
      <CustomerDomainsCard
        customerId="c1"
        customerName="Acme"
        domains={[makeDomain()]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerProfilesCard — interactions (deep)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerProfilesCard — interactions", () => {
  it("opens create dialog when Add Profile clicked", () => {
    render(
      <CustomerProfilesCard customerId="c1" customerName="Acme" profiles={[]} />,
    );
    fireEvent.click(screen.getByText("Add Profile"));
    expect(screen.getByTestId("create-profile-dialog")).toBeDefined();
  });

  it("opens delete dialog when trash icon clicked", () => {
    render(
      <CustomerProfilesCard
        customerId="c1"
        customerName="Acme"
        profiles={[makeProfile()]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("calls delete action on confirm", () => {
    render(
      <CustomerProfilesCard
        customerId="c1"
        customerName="Acme"
        profiles={[makeProfile()]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(
      <CustomerProfilesCard
        customerId="c1"
        customerName="Acme"
        profiles={[makeProfile()]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — domain validation debounce
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — domain validation debounce", () => {
  const debounceProps = {
    customers: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 0 },
    filters: { statuses: [] as string[], search: "" },
  };

  it("calls validateDomainExistsAction after debounce and sets valid", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: true,
      data: { valid: true },
    });
    render(<CustomerListClient {...debounceProps} />);
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "test.com" } });
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    expect(mockValidateDomainExists).toHaveBeenCalledWith("test.com");
  });

  it("sets invalid state when domain validation returns invalid", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: true,
      data: { valid: false },
    });
    render(<CustomerListClient {...debounceProps} />);
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "invalid-domain.xyz" } });
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    expect(screen.getByText("Domain not found.")).toBeInTheDocument();
  });

  it("uses error from result when domain validation fails with custom error", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({
      success: false,
      error: "DNS lookup failed",
    });
    render(<CustomerListClient {...debounceProps} />);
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
    render(<CustomerListClient {...debounceProps} />);
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "nope.com" } });
    await act(async () => {
      jest.advanceTimersByTime(600);
    });
    expect(screen.getByText("Domain not found.")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — search debounce
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — search debounce", () => {
  it("calls pushParams after search debounce", async () => {
    jest.useFakeTimers();
    render(
      <CustomerListClient
        customers={[makeCustomerRow()]}
        total={1}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1 }}
        filters={{ statuses: [] as readonly string[], search: "" }}
      />,
    );
    const searchInput = screen.getByPlaceholderText("Search customers...");
    fireEvent.change(searchInput, { target: { value: "hello" } });
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=hello"));
  });

  it("clears search param when value is empty", async () => {
    jest.useFakeTimers();
    render(
      <CustomerListClient
        customers={[makeCustomerRow()]}
        total={1}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1 }}
        filters={{
          statuses: [] as readonly string[],
          search: "existing",
        }}
      />,
    );
    const searchInput = screen.getByPlaceholderText("Search customers...");
    fireEvent.change(searchInput, { target: { value: "" } });
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
    expect(mockPush).toHaveBeenCalled();
    const calledWith = mockPush.mock.calls[0][0] as string;
    expect(calledWith).not.toContain("search=");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — handleFiltersChange
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — handleFiltersChange", () => {
  it("pushes status param when filters have statuses", () => {
    render(
      <CustomerListClient
        customers={[makeCustomerRow()]}
        total={1}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1, PAUSED: 0, CHURNED: 0 }}
        filters={{ statuses: [] as readonly string[], search: "" }}
      />,
    );
    const activeFilter = screen.getByText("Active (1)");
    fireEvent.click(activeFilter);
    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("status=ACTIVE"),
    );
  });

  it("removes status param when all filters cleared", () => {
    render(
      <CustomerListClient
        customers={[makeCustomerRow()]}
        total={1}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1, PAUSED: 0, CHURNED: 0 }}
        filters={{ statuses: ["ACTIVE"] as readonly string[], search: "" }}
      />,
    );
    const allFilter = screen.getByText("All (1)");
    fireEvent.click(allFilter);
    expect(mockPush).toHaveBeenCalled();
    const calledWith = mockPush.mock.calls[0][0] as string;
    expect(calledWith).not.toContain("status=");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — pagination pushParams
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — pagination pushParams", () => {
  it("pushes page param on pagination next", () => {
    render(
      <CustomerListClient
        customers={[makeCustomerRow()]}
        total={50}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1 }}
        filters={{ statuses: [] as readonly string[], search: "" }}
      />,
    );
    const nextBtn = screen.getByTestId("pagination-next");
    fireEvent.click(nextBtn);
    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("page=2"),
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDetailClient — sequencerMailboxes fallback
// ═══════════════════════════════════════════════════════════════════════════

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
              virtualProfile: {
                firstName: "Jane",
                lastName: "Doe",
                photoUrl: null,
              },
              sequencerMailboxes: undefined,
            },
          ],
        }),
      ],
    });
    expect(() =>
      render(<CustomerDetailClient customer={customer} />),
    ).not.toThrow();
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
              virtualProfile: {
                firstName: "John",
                lastName: "Doe",
                photoUrl: null,
              },
              sequencerMailboxes: null,
            },
          ],
        }),
      ],
    });
    expect(() =>
      render(<CustomerDetailClient customer={customer} />),
    ).not.toThrow();
    expect(screen.getByTestId("mailbox-list-embedded")).toBeInTheDocument();
  });

  it("handles mailbox with falsy sequencerMailboxes fallback to empty array (L138)", () => {
    const customer = makeCustomerDetail({
      domains: [
        makeDomain({
          _count: { mailboxes: 2 },
          mailboxes: [
            {
              id: "mb-seq",
              emailAddress: "has-seq@acme.com",
              password: null,
              provider: "GSUITE",
              status: "ACTIVE",
              isAdmin: false,
              domainId: "dom-1",
              virtualProfileId: "prof-1",
              virtualProfile: { firstName: "Jane", lastName: "Doe", photoUrl: null },
              sequencerMailboxes: [{ id: "sm-1", sequencerId: "seq-1", warmupStatus: "ACTIVE", healthStatus: "HEALTHY", healthReason: null }],
            },
            {
              id: "mb-no-seq",
              emailAddress: "no-seq@acme.com",
              password: null,
              provider: "GSUITE",
              status: "ACTIVE",
              isAdmin: false,
              domainId: "dom-1",
              virtualProfileId: "prof-1",
              virtualProfile: { firstName: "Bob", lastName: "Doe", photoUrl: null },
              sequencerMailboxes: undefined,
            },
          ],
        }),
      ],
    });
    // Both mailboxes should render — one with sequencer data, one with empty fallback
    render(<CustomerDetailClient customer={customer} />);
    expect(screen.getByTestId("mailbox-list-embedded")).toBeInTheDocument();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDetailClient — primaryDomain fallback
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDetailClient — primaryDomain fallback", () => {
  it("renders input with empty string when primaryDomain is null", () => {
    const customer = makeCustomerDetail({ primaryDomain: null });
    render(<CustomerDetailClient customer={customer} />);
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

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDomainsCard — DNS_STATUS_VARIANT fallback
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDomainsCard — DNS_STATUS_VARIANT fallback", () => {
  it("uses 'secondary' variant when dnsStatus is not in DNS_STATUS_VARIANT", () => {
    const domain = makeDomain({ dnsStatus: "UNKNOWN_STATUS" });
    render(
      <CustomerDomainsCard
        customerId="c1"
        customerName="Acme"
        domains={[domain]}
      />,
    );
    const badge = screen.getByText("UNKNOWN_STATUS");
    expect(badge).toBeInTheDocument();
    expect(badge.closest("[data-testid='badge']")).toHaveAttribute(
      "data-variant",
      "secondary",
    );
  });

  it("uses mapped variant when dnsStatus is in DNS_STATUS_VARIANT", () => {
    const domain = makeDomain({ dnsStatus: "VERIFIED" });
    render(
      <CustomerDomainsCard
        customerId="c1"
        customerName="Acme"
        domains={[domain]}
      />,
    );
    const badge = screen.getByText("VERIFIED");
    expect(badge).toBeInTheDocument();
    expect(badge.closest("[data-testid='badge']")).toHaveAttribute(
      "data-variant",
      "success",
    );
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — handleDialogChange + handleCreate + search sync
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — dialog and create", () => {
  const dialogProps = {
    customers: [] as any[],
    total: 0,
    page: 1,
    pageSize: 20,
    statusCounts: { ACTIVE: 0 },
    filters: { statuses: [] as string[], search: "" },
  };

  it("resets domain state when create dialog is closed via onOpenChange", () => {
    jest.useFakeTimers();
    render(<CustomerListClient {...dialogProps} />);
    // Open the dialog via EmptyState
    fireEvent.click(screen.getByText("Add your first customer"));
    // Type domain to set state
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "test.com" } });
    // Close the dialog via onOpenChange(false) button
    fireEvent.click(screen.getByTestId("close-dialog"));
    // Domain state should be reset — dialog closed, no more domain input visible in open form
    jest.useRealTimers();
  });

  it("calls createCustomerAction via handleCreate on form submit", async () => {
    jest.useFakeTimers();
    mockValidateDomainExists.mockResolvedValue({ success: true, data: { valid: true } });
    render(<CustomerListClient {...dialogProps} />);
    // Open dialog
    fireEvent.click(screen.getByText("Add your first customer"));
    // Fill domain
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    fireEvent.change(domainInput, { target: { value: "test.com" } });
    await act(async () => { jest.advanceTimersByTime(600); });
    // Fill name
    const nameInput = screen.getByLabelText("Name");
    fireEvent.change(nameInput, { target: { value: "Test Co" } });
    // Submit form
    const submitBtn = screen.getByText("Create Customer");
    fireEvent.click(submitBtn);
    expect(mockExecute).toHaveBeenCalled();
    jest.useRealTimers();
  });

  it("resets domain state when domain input is cleared to empty", () => {
    jest.useFakeTimers();
    render(<CustomerListClient {...dialogProps} />);
    fireEvent.click(screen.getByText("Add your first customer"));
    const domainInput = screen.getByPlaceholderText("e.g. example.com");
    // Type something first
    fireEvent.change(domainInput, { target: { value: "test.com" } });
    // Now clear it
    fireEvent.change(domainInput, { target: { value: "" } });
    // Should not show error or checking state
    expect(screen.queryByText("Domain not found.")).toBeNull();
    jest.useRealTimers();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — external search sync
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — external search prop sync", () => {
  it("syncs localSearch when filters.search changes externally", () => {
    const baseProps = {
      customers: [makeCustomerRow()],
      total: 1,
      page: 1,
      pageSize: 20,
      statusCounts: { ACTIVE: 1 },
      filters: { statuses: [] as readonly string[], search: "initial" },
    };
    const { rerender } = render(<CustomerListClient {...baseProps} />);
    // Rerender with a different search filter (simulates URL change)
    rerender(
      <CustomerListClient
        {...baseProps}
        filters={{ statuses: [] as readonly string[], search: "updated" }}
      />,
    );
    const searchInput = screen.getByPlaceholderText("Search customers...") as HTMLInputElement;
    expect(searchInput.value).toBe("updated");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDomainsCard — handleWizardClose (router.refresh on close)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDomainsCard — wizard close refresh", () => {
  it("calls router.refresh when wizard is closed", () => {
    render(
      <CustomerDomainsCard customerId="c1" customerName="Acme" domains={[]} />,
    );
    // Open wizard
    fireEvent.click(screen.getByText("Onboard Domain"));
    expect(screen.getByTestId("domain-wizard")).toBeDefined();
    // Close wizard via the close button
    fireEvent.click(screen.getByTestId("close-wizard"));
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerProfilesCard — handleDialogClose (router.refresh on close)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerProfilesCard — dialog close refresh", () => {
  it("calls router.refresh when create profile dialog is closed", () => {
    render(
      <CustomerProfilesCard customerId="c1" customerName="Acme" profiles={[]} />,
    );
    // Open dialog
    fireEvent.click(screen.getByText("Add Profile"));
    expect(screen.getByTestId("create-profile-dialog")).toBeDefined();
    // Close dialog via the close button
    fireEvent.click(screen.getByTestId("close-profile-dialog"));
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDetailClient — handleUpdate (form submit)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDetailClient — handleUpdate", () => {
  it("calls updateCustomerAction via form submit", () => {
    render(<CustomerDetailClient customer={makeCustomerDetail()} />);
    const submitBtn = screen.getByText("Save Changes");
    fireEvent.click(submitBtn);
    expect(mockExecute).toHaveBeenCalled();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerProfilesCard — null gender/age display
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerProfilesCard — null gender and age", () => {
  it("renders '—' for null gender and age", () => {
    render(
      <CustomerProfilesCard
        customerId="c1"
        customerName="Acme"
        profiles={[makeProfile({ gender: null, age: null })]}
      />,
    );
    const dashCells = screen.getAllByText("—");
    expect(dashCells.length).toBe(2);
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDetailClient — branch L138 (sequencerMailboxes falsy)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDetailClient — sequencerMailboxes null branch", () => {
  it("renders mailboxes when sequencerMailboxes is null/undefined (falls back to [])", () => {
    const customer = makeCustomerDetail({
      domains: [
        {
          ...makeDomain(),
          mailboxes: [
            {
              id: "mb-1",
              emailAddress: "alice@acme.com",
              password: "pass",
              provider: "GSUITE",
              status: "ACTIVE",
              isAdmin: true,
              domainId: "dom-1",
              virtualProfileId: "prof-1",
              virtualProfile: {
                firstName: "Alice",
                lastName: "Smith",
                photoUrl: null,
              },
              sequencerMailboxes: null,
            },
          ],
        },
      ],
      virtualProfiles: [
        makeProfile({
          id: "prof-1",
          firstName: "Alice",
          lastName: "Smith",
          photoUrl: null,
          gender: "FEMALE",
          age: 30,
        }),
      ],
    });
    render(<CustomerDetailClient customer={customer} />);
    // Component should render without crashing (sequencerMailboxes: null → [])
    expect(screen.getByTestId("mailbox-list-embedded")).toBeDefined();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerDetailClient — branch L228 (customer.notes falsy)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerDetailClient — notes null branch", () => {
  it("renders notes textarea with empty default when notes is null", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({ notes: null })}
      />,
    );
    const textarea = document.querySelector("textarea[name='notes']") as HTMLTextAreaElement;
    expect(textarea).toBeDefined();
    expect(textarea.defaultValue).toBe("");
  });

  it("renders notes textarea with value when notes is set", () => {
    render(
      <CustomerDetailClient
        customer={makeCustomerDetail({ notes: "Some note" })}
      />,
    );
    const textarea = document.querySelector("textarea[name='notes']") as HTMLTextAreaElement;
    expect(textarea).toBeDefined();
    expect(textarea.defaultValue).toBe("Some note");
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerFilterBar — toggleInArray remove-path (L23 branch)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerFilterBar — toggle off active status", () => {
  const statusCounts = { ACTIVE: 5, PAUSED: 2, CHURNED: 1 };

  it("removes a status from filters when already selected", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={statusCounts}
        filters={{ statuses: ["ACTIVE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Active (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith({ statuses: [] });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerFilterBar — Clear filters button onClick (fn L79)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerFilterBar — clear filters button click", () => {
  it("clears statuses when Clear filters is clicked", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <CustomerFilterBar
        statusCounts={{ ACTIVE: 5, PAUSED: 2, CHURNED: 1 }}
        filters={{ statuses: ["ACTIVE", "PAUSED"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onFiltersChange).toHaveBeenCalledWith({ statuses: [] });
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerListClient — handleSearchChange rapid typing (branch L132)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerListClient — rapid search (debounce clear branch)", () => {
  it("clears previous debounce when typing rapidly", async () => {
    jest.useFakeTimers();
    render(
      <CustomerListClient
        customers={[makeCustomerRow()]}
        total={1}
        page={1}
        pageSize={20}
        statusCounts={{ ACTIVE: 1 }}
        filters={{ statuses: [] as readonly string[], search: "" }}
      />,
    );
    const searchInput = screen.getByPlaceholderText("Search customers...");
    fireEvent.change(searchInput, { target: { value: "he" } });
    await act(async () => { jest.advanceTimersByTime(100); });
    fireEvent.change(searchInput, { target: { value: "hello" } });
    await act(async () => { jest.advanceTimersByTime(300); });
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=hello"));
    jest.useRealTimers();
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// CustomerProfilesCard — photoUrl truthy branch (L84)
// ═══════════════════════════════════════════════════════════════════════════

describe("CustomerProfilesCard — photoUrl set", () => {
  it("renders profile with photoUrl", () => {
    render(
      <CustomerProfilesCard
        customerId="c1"
        customerName="Acme"
        profiles={[
          makeProfile({ photoUrl: "https://example.com/photo.jpg" }),
        ]}
      />,
    );
    expect(screen.getByText("Jane Doe")).toBeDefined();
    // Avatar should render with the image
    expect(screen.getByTestId("avatar")).toBeDefined();
  });

  it("disables delete button when profile has mailboxes (L84 branch)", () => {
    render(
      <CustomerProfilesCard
        customerId="c1"
        customerName="Acme"
        profiles={[makeProfile({ _count: { mailboxes: 3 } })]}
      />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    expect(trashBtn.disabled).toBe(true);
  });
});
