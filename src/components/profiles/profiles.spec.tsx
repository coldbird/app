import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ─── Mocks ──────────────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>
      {children}
    </span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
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
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>
      {children}
    </div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => (
    <option value={value}>{children}</option>
  ),
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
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
  Avatar: ({ children }: any) => (
    <div data-testid="avatar">{children}</div>
  ),
  AvatarFallback: ({ children }: any) => <span>{children}</span>,
  AvatarImage: () => <img alt="" />,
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
    <div role="option" aria-selected={false} onClick={onSelect}>
      {children}
    </div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));

jest.mock("@tabler/icons-react", () => ({
  IconX: () => <svg data-testid="icon-x" />,
  IconSearch: () => <svg />,
  IconPlus: () => <svg />,
  IconTrash: () => <svg />,
  IconEye: () => <svg />,
  IconEdit: () => <svg />,
  IconCheck: () => <svg />,
  IconBuilding: () => <svg />,
  IconSelector: () => <svg />,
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

jest.mock("@/lib/ui-constants", () => ({
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
  ],
  GENDER_CONFIG: {
    MALE: { label: "Male", bg: "" },
    FEMALE: { label: "Female", bg: "" },
  },
  GENDER_VALUES: ["MALE", "FEMALE"],
}));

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
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
  ImageUpload: () => <div data-testid="image-upload" />,
}));

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: jest.fn<any>(), isPending: false }),
}));

jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: jest.fn<any>(),
  deleteVirtualProfileAction: jest.fn<any>(),
  updateVirtualProfileAction: jest.fn<any>(),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>(),
}));

// Mock child components for ProfileListClient tests
jest.mock("./create-profile-dialog", () => ({
  CreateProfileDialog: () => <div data-testid="create-dialog" />,
}));
jest.mock("./edit-profile-dialog", () => ({
  EditProfileDialog: () => <div data-testid="edit-dialog" />,
}));
jest.mock("./profile-filter-bar", () => ({
  ProfileFilterBar: () => <div data-testid="filter-bar" />,
}));
jest.mock("./profile-search-bar", () => ({
  ProfileSearchBar: () => <div data-testid="search-bar" />,
}));
jest.mock("./profile-customer-combobox", () => ({
  ProfileCustomerCombobox: () => <div data-testid="customer-cmb" />,
}));

// ─── requireActual for direct component tests ──────────────────────────────

const { ProfileSearchBar: RealProfileSearchBar } = jest.requireActual(
  "./profile-search-bar",
) as any;
const { ProfileFilterBar: RealProfileFilterBar } = jest.requireActual(
  "./profile-filter-bar",
) as any;
const { ProfileCustomerCombobox: RealProfileCustomerCombobox } =
  jest.requireActual("./profile-customer-combobox") as any;
const { CreateProfileDialog: RealCreateProfileDialog } = jest.requireActual(
  "./create-profile-dialog",
) as any;

// ─── Imports under test ─────────────────────────────────────────────────────

import { ProfileListClient } from "./profile-list-client";

// ─── Helpers ────────────────────────────────────────────────────────────────

const defaultListProps = {
  profiles: [],
  total: 0,
  page: 1,
  pageSize: 20,
  genderCounts: {} as Record<string, number>,
  filters: { genders: [] as string[], search: "", customerId: "" },
  customers: [{ id: "c1", name: "Acme Corp" }],
};

const sampleProfile = {
  id: "p1",
  firstName: "John",
  lastName: "Doe",
  gender: "MALE",
  age: 30,
  photoUrl: null,
  customerId: "c1",
  createdAt: "2025-01-01T00:00:00.000Z",
  customer: { id: "c1", name: "Acme Corp" },
  _count: { mailboxes: 0 },
};

// ─── Tests ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ── ProfileSearchBar ────────────────────────────────────────────────────────

describe("ProfileSearchBar", () => {
  it("renders search input with placeholder", () => {
    render(<RealProfileSearchBar value="" onChange={jest.fn<any>()} />);
    expect(
      screen.getByPlaceholderText("Search profiles..."),
    ).toBeInTheDocument();
  });

  it("shows clear button when value is non-empty", () => {
    render(<RealProfileSearchBar value="test" onChange={jest.fn<any>()} />);
    expect(screen.getByTestId("icon-x")).toBeInTheDocument();
  });

  it("hides clear button when value is empty", () => {
    render(<RealProfileSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.queryByTestId("icon-x")).not.toBeInTheDocument();
  });

  it("calls onChange when typing", () => {
    const onChange = jest.fn<any>();
    render(<RealProfileSearchBar value="" onChange={onChange} />);
    fireEvent.change(screen.getByPlaceholderText("Search profiles..."), {
      target: { value: "hello" },
    });
    expect(onChange).toHaveBeenCalledWith("hello");
  });

  it("calls onChange with empty string when clear button clicked", () => {
    const onChange = jest.fn<any>();
    render(<RealProfileSearchBar value="test" onChange={onChange} />);
    fireEvent.click(screen.getByTestId("icon-x").closest("button")!);
    expect(onChange).toHaveBeenCalledWith("");
  });
});

// ── ProfileFilterBar ────────────────────────────────────────────────────────

describe("ProfileFilterBar", () => {
  const defaultFilterProps = {
    genderCounts: { MALE: 5, FEMALE: 10 } as Record<string, number>,
    filters: { genders: [] as string[] },
    onFiltersChange: jest.fn<any>(),
  };

  it('shows "All" badge with total count', () => {
    render(<RealProfileFilterBar {...defaultFilterProps} />);
    expect(screen.getByText("All (15)")).toBeInTheDocument();
  });

  it("shows gender badges from GENDER_VALUES", () => {
    render(<RealProfileFilterBar {...defaultFilterProps} />);
    expect(screen.getByText("Male (5)")).toBeInTheDocument();
    expect(screen.getByText("Female (10)")).toBeInTheDocument();
  });

  it('shows "Clear filters" button when filters are active', () => {
    render(
      <RealProfileFilterBar
        {...defaultFilterProps}
        filters={{ genders: ["MALE"] }}
      />,
    );
    expect(screen.getByText("Clear filters")).toBeInTheDocument();
  });

  it('hides "Clear filters" when no filters are active', () => {
    render(<RealProfileFilterBar {...defaultFilterProps} />);
    expect(screen.queryByText("Clear filters")).not.toBeInTheDocument();
  });

  it("calls onFiltersChange when a gender badge is clicked", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <RealProfileFilterBar
        {...defaultFilterProps}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Male (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ genders: ["MALE"] }),
    );
  });
});

// ── ProfileCustomerCombobox ─────────────────────────────────────────────────

describe("ProfileCustomerCombobox", () => {
  const customers = [
    { id: "c1", name: "Acme Corp" },
    { id: "c2", name: "Beta Inc" },
  ];

  it('shows "All Customers" when no value is selected', () => {
    render(
      <RealProfileCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    expect(screen.getAllByText("All Customers").length).toBeGreaterThan(0);
  });

  it("shows customer name when value is selected", () => {
    render(
      <RealProfileCustomerCombobox
        customers={customers}
        value="c1"
        onChange={jest.fn<any>()}
      />,
    );
    // Button trigger shows "Acme Corp" (also in the dropdown list)
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveTextContent("Acme Corp");
  });

  it("renders all customer options in the list", () => {
    render(
      <RealProfileCustomerCombobox
        customers={customers}
        value={null}
        onChange={jest.fn<any>()}
      />,
    );
    // Both customers rendered as CommandItem children
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });
});

// ── CreateProfileDialog ─────────────────────────────────────────────────────

describe("CreateProfileDialog", () => {
  const dialogProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    customers: [{ id: "c1", name: "Acme Corp" }],
  };

  it('shows "Add Virtual Profile" title when open', () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByText("Add Virtual Profile")).toBeInTheDocument();
  });

  it("shows firstName and lastName inputs", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByText("First Name")).toBeInTheDocument();
    expect(screen.getByText("Last Name")).toBeInTheDocument();
  });

  it("shows Gender select", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    // The label contains "Gender" text and asterisk
    expect(screen.getByText(/Gender/)).toBeInTheDocument();
  });

  it("shows Age input", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByText(/Age/)).toBeInTheDocument();
  });

  it('shows "Create Profile" submit button', () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(
      screen.getByRole("button", { name: "Create Profile" }),
    ).toBeInTheDocument();
  });

  it("does not render when open is false", () => {
    render(<RealCreateProfileDialog {...dialogProps} open={false} />);
    expect(screen.queryByText("Add Virtual Profile")).not.toBeInTheDocument();
  });

  it("hides customer dropdown when defaultCustomerId is set", () => {
    render(<RealCreateProfileDialog {...dialogProps} defaultCustomerId="c1" />);
    // When defaultCustomerId is provided, the customer select is NOT shown
    expect(screen.queryByText("Customer")).not.toBeInTheDocument();
  });

  it("shows customer dropdown when defaultCustomerId is not set", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    // Without defaultCustomerId, the customer select IS shown
    expect(screen.getByText("Customer")).toBeInTheDocument();
  });

  it("renders customer options in dropdown", () => {
    render(<RealCreateProfileDialog {...dialogProps} customers={[{ id: "c1", name: "Acme Corp" }, { id: "c2", name: "Beta Inc" }]} />);
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it("shows Photo upload area", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByTestId("image-upload")).toBeInTheDocument();
  });

  it("shows gender options from GENDER_OPTIONS", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    // Rendered via SelectItem which uses option element
    expect(screen.getByText("Male")).toBeInTheDocument();
    expect(screen.getByText("Female")).toBeInTheDocument();
  });
});

// ── ProfileListClient ───────────────────────────────────────────────────────

describe("ProfileListClient", () => {
  it("shows EmptyState when no profiles and no filters", () => {
    render(<ProfileListClient {...defaultListProps} />);
    expect(screen.getByTestId("empty-state")).toBeInTheDocument();
    expect(screen.getByText("No virtual profiles yet")).toBeInTheDocument();
  });

  it('shows "Virtual Profiles" card title when profiles exist', () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );
    expect(screen.getByText("Virtual Profiles")).toBeInTheDocument();
  });

  it('shows "Add Profile" button', () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );
    expect(
      screen.getByRole("button", { name: /Add Profile/ }),
    ).toBeInTheDocument();
  });

  it("renders the create dialog mock", () => {
    render(<ProfileListClient {...defaultListProps} />);
    expect(screen.getByTestId("create-dialog")).toBeInTheDocument();
  });
});
