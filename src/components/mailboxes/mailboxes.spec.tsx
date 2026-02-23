import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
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
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: any) => <div>{children}</div>,
  TooltipContent: ({ children }: any) => <div>{children}</div>,
  TooltipTrigger: ({ children }: any) => <div>{children}</div>,
  TooltipProvider: ({ children }: any) => <div>{children}</div>,
}));

// ── Icons ─────────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () => ({
  IconBolt: () => <svg data-testid="icon-bolt" />,
  IconX: () => <svg data-testid="icon-x" />,
  IconCheck: () => <svg />,
  IconBuilding: () => <svg />,
  IconSelector: () => <svg />,
  IconWorld: () => <svg />,
  IconPlus: () => <svg />,
  IconMailOff: () => <svg />,
  IconSearch: () => <svg />,
  IconArrowRight: () => <svg />,
  IconUsers: () => <svg />,
  IconUserCircle: () => <svg />,
  IconMail: () => <svg />,
  IconCircleCheck: () => <svg data-testid="icon-circle-check" />,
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
jest.mock("@/components/shared/status-badges", () => ({
  StatusDot: ({ status }: any) => <span data-testid="status-dot">{status}</span>,
}));

// ── Hooks / Libs ──────────────────────────────────────────────
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: jest.fn<any>(), isPending: false }),
}));

jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active", bg: "" },
    PENDING: { label: "Pending", bg: "" },
    SUSPENDED: { label: "Suspended", bg: "" },
  },
  MAILBOX_STATUS_OPTIONS: ["ACTIVE", "PENDING", "SUSPENDED"],
  MAILBOX_PROVIDER_CONFIG: {
    GSUITE: { label: "Google", icon: "G" },
    MICROSOFT365: { label: "Microsoft 365", icon: "M" },
    SMTP: { label: "SMTP", icon: "S" },
  },
  MAILBOX_PROVIDER_OPTIONS: ["GSUITE", "MICROSOFT365", "SMTP"],
}));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: any[]) => args.filter(Boolean).join(" "),
  generateSecurePassword: () => "SecurePass123!",
  getInitials: (name: string) =>
    name
      .split(" ")
      .map((n: string) => n[0])
      .join("")
      .toUpperCase(),
}));

jest.mock("@/actions/mailbox.actions", () => ({
  createMailboxAction: jest.fn<any>(),
  deleteMailboxAction: jest.fn<any>(),
  updateMailboxStatusAction: jest.fn<any>(),
  bulkUpdateMailboxStatusAction: jest.fn<any>(),
  checkMailboxUsernameAction: jest.fn<any>(),
}));

// ── Mock ALL child components for MailboxListClient ───────────
jest.mock("./mailbox-filter-bar", () => ({
  MailboxFilterBar: () => <div data-testid="filter-bar" />,
}));
jest.mock("./mailbox-search-bar", () => ({
  MailboxSearchBar: () => <div data-testid="search-bar" />,
}));
jest.mock("./mailbox-domain-combobox", () => ({
  MailboxDomainCombobox: () => <div data-testid="domain-cmb" />,
}));
jest.mock("./mailbox-customer-combobox", () => ({
  MailboxCustomerCombobox: () => <div data-testid="customer-cmb" />,
}));
jest.mock("./mailbox-profile-combobox", () => ({
  MailboxProfileCombobox: () => <div data-testid="profile-cmb" />,
}));
jest.mock("./mailbox-bulk-bar", () => ({
  MailboxBulkBar: () => <div data-testid="bulk-bar" />,
}));
jest.mock("./mailbox-table", () => ({
  MailboxTable: () => <div data-testid="mailbox-table" />,
}));
jest.mock("./create-mailbox-form", () => ({
  CreateMailboxForm: () => <div data-testid="create-form" />,
}));
jest.mock("./create-mailbox-success", () => ({
  CreateMailboxSuccess: () => <div data-testid="create-success" />,
}));

// ── Import real components via requireActual ──────────────────
const { MailboxBulkBar: RealMailboxBulkBar } = jest.requireActual(
  "./mailbox-bulk-bar",
) as any;
const { MailboxCustomerCombobox: RealMailboxCustomerCombobox } =
  jest.requireActual("./mailbox-customer-combobox") as any;
const { MailboxDomainCombobox: RealMailboxDomainCombobox } =
  jest.requireActual("./mailbox-domain-combobox") as any;
const { MailboxFilterBar: RealMailboxFilterBar } = jest.requireActual(
  "./mailbox-filter-bar",
) as any;
const { CreateMailboxSuccess: RealCreateMailboxSuccess } = jest.requireActual(
  "./create-mailbox-success",
) as any;

// ── Import mocked MailboxListClient ───────────────────────────
import { MailboxListClient } from "./mailbox-list-client";

// ── Helpers ───────────────────────────────────────────────────
const defaultFilters = {
  statuses: [] as string[],
  providers: [] as string[],
  search: "",
  domainId: "",
  customerId: "",
  profileId: "",
  isAdmin: null as boolean | null,
};

const makeMailbox = (overrides: Record<string, any> = {}) => ({
  id: "mb-1",
  emailAddress: "john@example.com",
  password: "pass",
  provider: "GSUITE",
  status: "ACTIVE",
  isAdmin: false,
  domainId: "dom-1",
  virtualProfileId: "vp-1",
  smtpHost: null,
  smtpPort: null,
  smtpUsername: null,
  createdAt: "2025-01-01T00:00:00Z",
  domain: { id: "dom-1", name: "example.com" },
  virtualProfile: {
    id: "vp-1",
    firstName: "John",
    lastName: "Doe",
    photoUrl: null,
  },
  sequencerMailboxes: [],
  ...overrides,
});

// ══════════════════════════════════════════════════════════════
// Tests
// ══════════════════════════════════════════════════════════════

beforeEach(() => {
  jest.clearAllMocks();
});

// ── MailboxBulkBar ────────────────────────────────────────────
describe("MailboxBulkBar", () => {
  const baseProps = {
    selectedCount: 0,
    bulkStatus: "ACTIVE",
    onBulkStatusChange: jest.fn<any>(),
    onApply: jest.fn<any>(),
    onClear: jest.fn<any>(),
    isPending: false,
  };

  it("returns null when selectedCount is 0", () => {
    const { container } = render(<RealMailboxBulkBar {...baseProps} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows selected count badge when selectedCount > 0", () => {
    render(<RealMailboxBulkBar {...baseProps} selectedCount={5} />);
    expect(screen.getByText("5")).toBeInTheDocument();
    expect(screen.getByText("selected")).toBeInTheDocument();
  });

  it("shows Apply and Clear buttons", () => {
    render(<RealMailboxBulkBar {...baseProps} selectedCount={3} />);
    expect(screen.getByText("Apply")).toBeInTheDocument();
    expect(screen.getByText("Clear")).toBeInTheDocument();
  });

  it("calls onApply when Apply button is clicked", () => {
    render(<RealMailboxBulkBar {...baseProps} selectedCount={2} />);
    fireEvent.click(screen.getByText("Apply"));
    expect(baseProps.onApply).toHaveBeenCalledTimes(1);
  });

  it("calls onClear when Clear button is clicked", () => {
    render(<RealMailboxBulkBar {...baseProps} selectedCount={2} />);
    fireEvent.click(screen.getByText("Clear"));
    expect(baseProps.onClear).toHaveBeenCalledTimes(1);
  });

  it("disables Apply button when isPending is true", () => {
    render(
      <RealMailboxBulkBar {...baseProps} selectedCount={2} isPending={true} />,
    );
    const applyBtn = screen.getByText("Apply");
    expect(applyBtn.closest("button")).toBeDisabled();
  });
});

// ── MailboxCustomerCombobox ───────────────────────────────────
describe("MailboxCustomerCombobox", () => {
  const customers = [
    { id: "c-1", name: "Acme Corp" },
    { id: "c-2", name: "Beta Inc" },
  ];

  it('shows "All Customers" when no value is selected', () => {
    render(
      <RealMailboxCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveTextContent("All Customers");
  });

  it("shows customer name when a customer is selected", () => {
    render(
      <RealMailboxCustomerCombobox
        customers={customers}
        value="c-1"
        onChange={jest.fn<any>()}
      />,
    );
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveTextContent("Acme Corp");
  });

  it("renders all customer options in the list", () => {
    render(
      <RealMailboxCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it('renders "All Customers" option in the command list', () => {
    render(
      <RealMailboxCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    // Trigger button + command list both show "All Customers"
    const allCustomers = screen.getAllByText("All Customers");
    expect(allCustomers.length).toBeGreaterThanOrEqual(2);
  });
});

// ── MailboxDomainCombobox ─────────────────────────────────────
describe("MailboxDomainCombobox", () => {
  const domains = [
    { id: "d-1", name: "example.com" },
    { id: "d-2", name: "test.org" },
  ];

  it('shows "All Domains" when no value is selected', () => {
    render(
      <RealMailboxDomainCombobox
        domains={domains}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveTextContent("All Domains");
  });

  it("shows domain name when a domain is selected", () => {
    render(
      <RealMailboxDomainCombobox
        domains={domains}
        value="d-1"
        onChange={jest.fn<any>()}
      />,
    );
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveTextContent("example.com");
  });

  it("renders all domain options in the list", () => {
    render(
      <RealMailboxDomainCombobox
        domains={domains}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("example.com")).toBeInTheDocument();
    expect(screen.getByText("test.org")).toBeInTheDocument();
  });
});

// ── MailboxFilterBar ──────────────────────────────────────────
describe("MailboxFilterBar", () => {
  const defaultCounts: Record<string, number> = {
    ACTIVE: 10,
    PENDING: 3,
    SUSPENDED: 1,
  };
  const emptyFilters = {
    statuses: [] as string[],
    providers: [] as string[],
    isAdmin: null as boolean | null,
  };

  it('shows "All" badge with total count', () => {
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={emptyFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("All (14)")).toBeInTheDocument();
  });

  it("shows status filter badges with counts", () => {
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={emptyFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Active (10)")).toBeInTheDocument();
    expect(screen.getByText("Pending (3)")).toBeInTheDocument();
    expect(screen.getByText("Suspended (1)")).toBeInTheDocument();
  });

  it("shows provider filter badges", () => {
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={emptyFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("G Google")).toBeInTheDocument();
    expect(screen.getByText("M Microsoft 365")).toBeInTheDocument();
    expect(screen.getByText("S SMTP")).toBeInTheDocument();
  });

  it("shows Admin Yes/No badges", () => {
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={emptyFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Yes")).toBeInTheDocument();
    expect(screen.getByText("No")).toBeInTheDocument();
  });

  it('shows "Clear filters" when any filter is active', () => {
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={{ ...emptyFilters, statuses: ["ACTIVE"] }}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.getByText("Clear filters")).toBeInTheDocument();
  });

  it('does not show "Clear filters" when no filter is active', () => {
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={emptyFilters}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    expect(screen.queryByText("Clear filters")).not.toBeInTheDocument();
  });

  it("calls onFiltersChange when a status badge is clicked", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <RealMailboxFilterBar
        statusCounts={defaultCounts}
        filters={emptyFilters}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Active (10)"));
    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ statuses: ["ACTIVE"] }),
    );
  });
});

// ── CreateMailboxSuccess ──────────────────────────────────────
describe("CreateMailboxSuccess", () => {
  const baseProps = {
    createdEmail: "hello@example.com",
    onDifferentCustomer: jest.fn<any>(),
    onDifferentDomain: jest.fn<any>(),
    onDifferentProfile: jest.fn<any>(),
    onSameProfile: jest.fn<any>(),
    onClose: jest.fn<any>(),
  };

  it('shows "Mailbox Created!" heading', () => {
    render(<RealCreateMailboxSuccess {...baseProps} />);
    expect(screen.getByText("Mailbox Created!")).toBeInTheDocument();
  });

  it("shows the created email address", () => {
    render(<RealCreateMailboxSuccess {...baseProps} />);
    expect(screen.getByText("hello@example.com")).toBeInTheDocument();
  });

  it("shows all 4 action buttons", () => {
    render(<RealCreateMailboxSuccess {...baseProps} />);
    expect(screen.getByText("Different customer")).toBeInTheDocument();
    expect(screen.getByText("Different domain")).toBeInTheDocument();
    expect(screen.getByText("Different virtual profile")).toBeInTheDocument();
    expect(screen.getByText("Same virtual profile")).toBeInTheDocument();
  });

  it("hides customer action when hideCustomerAction is true", () => {
    render(
      <RealCreateMailboxSuccess {...baseProps} hideCustomerAction={true} />,
    );
    expect(screen.queryByText("Different customer")).not.toBeInTheDocument();
    expect(screen.getByText("Different domain")).toBeInTheDocument();
  });

  it('shows "Done, close dialog" button', () => {
    render(<RealCreateMailboxSuccess {...baseProps} />);
    expect(screen.getByText("Done, close dialog")).toBeInTheDocument();
  });

  it("calls onClose when done button is clicked", () => {
    render(<RealCreateMailboxSuccess {...baseProps} />);
    fireEvent.click(screen.getByText("Done, close dialog"));
    expect(baseProps.onClose).toHaveBeenCalledTimes(1);
  });
});

// ── MailboxListClient ─────────────────────────────────────────
describe("MailboxListClient", () => {
  const baseProps = {
    mailboxes: [] as any[],
    total: 0,
    page: 1,
    pageSize: 25,
    statusCounts: {} as Record<string, number>,
    filters: defaultFilters,
    customers: [],
    domains: [],
    profiles: [],
  };

  it("shows EmptyState when there are no mailboxes at all", () => {
    render(<MailboxListClient {...baseProps} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No mailboxes yet")).toBeInTheDocument();
  });

  it('shows Card with "Mailboxes" title when mailboxes exist', () => {
    render(
      <MailboxListClient
        {...baseProps}
        mailboxes={[makeMailbox()]}
        total={1}
        statusCounts={{ ACTIVE: 1 }}
      />,
    );
    expect(screen.getByText("Mailboxes")).toBeInTheDocument();
    expect(screen.getByTestId("card")).toBeInTheDocument();
  });

  it("shows total count in card description", () => {
    render(
      <MailboxListClient
        {...baseProps}
        mailboxes={[makeMailbox()]}
        total={1}
        statusCounts={{ ACTIVE: 1 }}
      />,
    );
    expect(screen.getByText("1 total")).toBeInTheDocument();
  });

  it("renders MailboxTable when there are mailboxes", () => {
    render(
      <MailboxListClient
        {...baseProps}
        mailboxes={[makeMailbox()]}
        total={1}
        statusCounts={{ ACTIVE: 1 }}
      />,
    );
    expect(screen.getByTestId("mailbox-table")).toBeInTheDocument();
  });
});
