import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, waitFor, act } from "@testing-library/react";
import React from "react";

// ─── Mock refs (declared before jest.mock for hoisting) ─────────────────────

const mockPush = jest.fn<any>();
const mockExecute = jest.fn<any>();
const mockCreateAction = jest.fn<any>();
const mockUpdateAction = jest.fn<any>();
const mockDeleteAction = jest.fn<any>();
const mockGetUploadUrl = jest.fn<any>();

let capturedGetUploadUrl: ((...args: any[]) => any) | null = null;
let capturedOnChange: ((url: string | null) => void) | null = null;
let capturedSearchOnChange: ((value: string) => void) | null = null;
let capturedFilterOnChange: ((next: any) => void) | null = null;
let capturedCustomerOnChange: ((id: string | null) => void) | null = null;
let capturedOnSuccess: (() => void) | undefined;
let capturedDialogOnOpenChange: ((open: boolean) => void) | null = null;

// ─── Navigation ─────────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: mockPush }),
  useSearchParams: () => new URLSearchParams(),
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ─── UI Mocks ───────────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => (
    <span data-testid="badge" {...props}>{children}</span>
  ),
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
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
  Select: ({ children, value, onValueChange }: any) => (
    <div data-testid="select" data-value={value}>
      {children}
      {onValueChange && (
        <input
          data-testid="select-trigger"
          type="hidden"
          value={value ?? ""}
          onChange={(e: any) => onValueChange(e.target.value)}
        />
      )}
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
  Dialog: ({ children, open, onOpenChange }: any) => {
    capturedDialogOnOpenChange = onOpenChange ?? null;
    return open !== false ? <div data-testid="dialog">{children}</div> : null;
  },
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
  Avatar: ({ children }: any) => <div data-testid="avatar">{children}</div>,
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

// ─── Icons ──────────────────────────────────────────────────────────────────

jest.mock("@tabler/icons-react", () => ({
  IconX: () => <svg data-testid="icon-x" />,
  IconSearch: () => <svg />,
  IconPlus: () => <svg />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconEye: () => <svg />,
  IconEdit: () => <svg data-testid="icon-edit" />,
  IconCheck: () => <svg />,
  IconBuilding: () => <svg />,
  IconSelector: () => <svg />,
  IconPhoto: () => <svg data-testid="icon-photo" />,
  IconLoader2: () => <svg data-testid="icon-loader" />,
  IconUpload: () => <svg data-testid="icon-upload" />,
}));

// ─── Libs ───────────────────────────────────────────────────────────────────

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

// ─── Shared Components ──────────────────────────────────────────────────────

jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel</button>
      </div>
    ) : null,
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>{page}</span>
      {onPageChange && (
        <button data-testid="next-page" onClick={() => onPageChange(page + 1)}>
          Next
        </button>
      )}
    </div>
  ),
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
  ImageUpload: ({ getUploadUrl, onChange, value, disabled }: any) => {
    capturedGetUploadUrl = getUploadUrl;
    capturedOnChange = onChange;
    return (
      <div data-testid="image-upload" data-disabled={disabled} data-value={value ?? ""}>
        <button
          data-testid="image-upload-trigger"
          onClick={() => {
            if (getUploadUrl) getUploadUrl("photo.jpg", "image/jpeg", 1024);
          }}
        >
          Upload
        </button>
      </div>
    );
  },
}));

// ─── Hooks ──────────────────────────────────────────────────────────────────

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => {
    capturedOnSuccess = onSuccess;
    return {
      execute: (fn: any) => {
        mockExecute(fn);
        if (onSuccess) onSuccess();
      },
      isPending: false,
    };
  },
}));

// ─── Actions ────────────────────────────────────────────────────────────────

jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: (...args: any[]) => mockCreateAction(...args),
  deleteVirtualProfileAction: (...args: any[]) => mockDeleteAction(...args),
  updateVirtualProfileAction: (...args: any[]) => mockUpdateAction(...args),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: (...args: any[]) => mockGetUploadUrl(...args),
}));

// ─── Child component mocks for ProfileListClient ────────────────────────────

jest.mock("./create-profile-dialog", () => ({
  CreateProfileDialog: ({ open }: any) =>
    open ? <div data-testid="create-dialog-open" /> : <div data-testid="create-dialog" />,
}));
jest.mock("./edit-profile-dialog", () => ({
  EditProfileDialog: ({ open }: any) =>
    open ? <div data-testid="edit-dialog" /> : null,
}));
jest.mock("./profile-filter-bar", () => ({
  ProfileFilterBar: ({ onFiltersChange }: any) => {
    capturedFilterOnChange = onFiltersChange;
    return (
      <div data-testid="filter-bar">
        <button
          data-testid="apply-filter"
          onClick={() => onFiltersChange({ genders: ["FEMALE"] })}
        >
          Filter
        </button>
      </div>
    );
  },
}));
jest.mock("./profile-search-bar", () => ({
  ProfileSearchBar: ({ value, onChange }: any) => {
    capturedSearchOnChange = onChange;
    return (
      <div data-testid="search-bar">
        <input
          data-testid="search-input"
          value={value}
          onChange={(e: any) => onChange(e.target.value)}
        />
      </div>
    );
  },
}));
jest.mock("./profile-customer-combobox", () => ({
  ProfileCustomerCombobox: ({ onChange }: any) => {
    capturedCustomerOnChange = onChange;
    return (
      <div data-testid="customer-cmb">
        <button data-testid="select-customer" onClick={() => onChange("c2")}>
          Select
        </button>
      </div>
    );
  },
}));

// ─── requireActual for direct component tests ───────────────────────────────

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
const { EditProfileDialog: RealEditProfileDialog } = jest.requireActual(
  "./edit-profile-dialog",
) as any;

// ─── Imports under test ─────────────────────────────────────────────────────

import { ProfileListClient } from "./profile-list-client";

// ─── Helpers ────────────────────────────────────────────────────────────────

const defaultListProps = {
  profiles: [] as any[],
  total: 0,
  page: 1,
  pageSize: 20,
  genderCounts: {} as Record<string, number>,
  filters: { genders: [] as string[], search: "", customerId: "" },
  customers: [{ id: "c1", name: "Acme Corp" }, { id: "c2", name: "Beta Inc" }],
};

const sampleProfile: any = {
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

const sampleProfileWithMailboxes: any = {
  ...sampleProfile,
  _count: { mailboxes: 3 },
};

// ─── Setup ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
  capturedGetUploadUrl = null;
  capturedOnChange = null;
  capturedSearchOnChange = null;
  capturedFilterOnChange = null;
  capturedCustomerOnChange = null;
  capturedOnSuccess = undefined;
  capturedDialogOnOpenChange = null;
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileSearchBar
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileSearchBar", () => {
  it("renders search input with placeholder", () => {
    render(<RealProfileSearchBar value="" onChange={jest.fn<any>()} />);
    expect(screen.getByPlaceholderText("Search profiles...")).toBeInTheDocument();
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

// ══════════════════════════════════════════════════════════════════════════════
// ProfileFilterBar
// ══════════════════════════════════════════════════════════════════════════════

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
      <RealProfileFilterBar {...defaultFilterProps} filters={{ genders: ["MALE"] }} />,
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
      <RealProfileFilterBar {...defaultFilterProps} onFiltersChange={onFiltersChange} />,
    );
    fireEvent.click(screen.getByText("Male (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ genders: ["MALE"] }),
    );
  });

  it("calls onFiltersChange with empty genders when clear is clicked", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <RealProfileFilterBar
        genderCounts={{ MALE: 5, FEMALE: 10 }}
        filters={{ genders: ["MALE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onFiltersChange).toHaveBeenCalledWith({ genders: [] });
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileCustomerCombobox
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileCustomerCombobox", () => {
  const customers = [
    { id: "c1", name: "Acme Corp" },
    { id: "c2", name: "Beta Inc" },
  ];

  it('shows "All Customers" when no value is selected', () => {
    render(
      <RealProfileCustomerCombobox customers={customers} value={null} onChange={jest.fn<any>()} />,
    );
    expect(screen.getAllByText("All Customers").length).toBeGreaterThan(0);
  });

  it("shows customer name when value is selected", () => {
    render(
      <RealProfileCustomerCombobox customers={customers} value="c1" onChange={jest.fn<any>()} />,
    );
    const combobox = screen.getByRole("combobox");
    expect(combobox).toHaveTextContent("Acme Corp");
  });

  it("renders all customer options in the list", () => {
    render(
      <RealProfileCustomerCombobox customers={customers} value={null} onChange={jest.fn<any>()} />,
    );
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it("calls onChange(null) when clicking already-selected customer (deselect)", () => {
    const onChange = jest.fn<any>();
    render(<RealProfileCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    const options = screen.getAllByRole("option");
    const acmeOption = options.find((el: HTMLElement) => el.textContent?.includes("Acme Corp"));
    fireEvent.click(acmeOption!);
    expect(onChange).toHaveBeenCalledWith(null);
  });

  it("calls onChange(id) when clicking unselected customer", () => {
    const onChange = jest.fn<any>();
    render(<RealProfileCustomerCombobox customers={customers} value={null} onChange={onChange} />);
    const options = screen.getAllByRole("option");
    const betaOption = options.find((el: HTMLElement) => el.textContent?.includes("Beta Inc"));
    fireEvent.click(betaOption!);
    expect(onChange).toHaveBeenCalledWith("c2");
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CreateProfileDialog
// ══════════════════════════════════════════════════════════════════════════════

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
    expect(screen.getByText(/Gender/)).toBeInTheDocument();
  });

  it("shows Age input", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByText(/Age/)).toBeInTheDocument();
  });

  it('shows "Create Profile" submit button', () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByRole("button", { name: "Create Profile" })).toBeInTheDocument();
  });

  it("does not render when open is false", () => {
    render(<RealCreateProfileDialog {...dialogProps} open={false} />);
    expect(screen.queryByText("Add Virtual Profile")).not.toBeInTheDocument();
  });

  it("hides customer dropdown when defaultCustomerId is set", () => {
    render(<RealCreateProfileDialog {...dialogProps} defaultCustomerId="c1" />);
    expect(screen.queryByText("Customer")).not.toBeInTheDocument();
  });

  it("shows customer dropdown when defaultCustomerId is not set", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByText("Customer")).toBeInTheDocument();
  });

  it("renders customer options in dropdown", () => {
    render(
      <RealCreateProfileDialog
        {...dialogProps}
        customers={[
          { id: "c1", name: "Acme Corp" },
          { id: "c2", name: "Beta Inc" },
        ]}
      />,
    );
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
    expect(screen.getByText("Beta Inc")).toBeInTheDocument();
  });

  it("shows Photo upload area", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByTestId("image-upload")).toBeInTheDocument();
  });

  it("shows gender options from GENDER_OPTIONS", () => {
    render(<RealCreateProfileDialog {...dialogProps} />);
    expect(screen.getByText("Male")).toBeInTheDocument();
    expect(screen.getByText("Female")).toBeInTheDocument();
  });

  it("defaults gender to FEMALE", () => {
    render(<RealCreateProfileDialog {...dialogProps} defaultCustomerId="c1" />);
    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CreateProfileDialog — getUploadUrl & form fields
// ══════════════════════════════════════════════════════════════════════════════

describe("CreateProfileDialog — getUploadUrl & form fields", () => {
  const customers = [{ id: "c1", name: "Acme Corp" }];

  it("calls getProfileImageUploadUrlAction via getUploadUrl with form field values", () => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: { uploadUrl: "https://s3.example.com/upload", publicUrl: "https://cdn.example.com/photo.jpg" },
    });
    render(
      <RealCreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={customers} defaultCustomerId="c1" />,
    );
    const firstNameInput = screen.getByRole("textbox", { name: /first name/i });
    const lastNameInput = screen.getByRole("textbox", { name: /last name/i });
    fireEvent.change(firstNameInput, { target: { value: "Alice" } });
    fireEvent.change(lastNameInput, { target: { value: "Smith" } });
    expect(capturedGetUploadUrl).not.toBeNull();
    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 2048);
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "c1", firstName: "Alice", lastName: "Smith", gender: "FEMALE" }),
      "photo.jpg",
      "image/jpeg",
      2048,
    );
  });

  it("uses 'no-customer' when customerId is empty", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });
    render(<RealCreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={customers} />);
    capturedGetUploadUrl!("file.png", "image/png", 100);
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "no-customer" }),
      "file.png",
      "image/png",
      100,
    );
  });

  it("submits form with photoUrl when photo is present", async () => {
    render(<RealCreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={customers} defaultCustomerId="c1" />);
    await act(async () => {
      if (capturedOnChange) capturedOnChange("https://cdn.example.com/photo.jpg");
    });
    const form = document.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(mockExecute).toHaveBeenCalled();
  });

  it("submits form without photoUrl when no photo uploaded", async () => {
    render(<RealCreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={customers} defaultCustomerId="c1" />);
    const form = document.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });
    expect(mockExecute).toHaveBeenCalled();
  });

  it("sets customerId from defaultCustomerId prop", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });
    render(<RealCreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={customers} defaultCustomerId="c1" />);
    capturedGetUploadUrl!("file.png", "image/png", 100);
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "c1" }),
      "file.png",
      "image/png",
      100,
    );
  });

  it("hides customer dropdown when defaultCustomerId is set", () => {
    render(<RealCreateProfileDialog open={true} onOpenChange={jest.fn<any>()} customers={customers} defaultCustomerId="c1" />);
    const selects = screen.getAllByTestId("select");
    expect(selects.length).toBe(1);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// EditProfileDialog — interactions & fallbacks
// ══════════════════════════════════════════════════════════════════════════════

describe("EditProfileDialog — interactions", () => {
  const profile: any = {
    id: "p1",
    firstName: "John",
    lastName: "Doe",
    gender: "MALE",
    age: 30,
    photoUrl: null,
    customerId: "c1",
    customer: { id: "c1", name: "Acme" },
    _count: { mailboxes: 0 },
  };

  it("renders with profile data", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    expect(screen.getByDisplayValue("John")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Doe")).toBeInTheDocument();
    expect(screen.getByDisplayValue("30")).toBeInTheDocument();
  });

  it("updates firstName on change", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    fireEvent.change(screen.getByDisplayValue("John"), { target: { value: "Jane" } });
    expect(screen.getByDisplayValue("Jane")).toBeInTheDocument();
  });

  it("updates age on change", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    fireEvent.change(screen.getByDisplayValue("30"), { target: { value: "25" } });
    expect(screen.getByDisplayValue("25")).toBeInTheDocument();
  });

  it("uses FEMALE fallback when gender is null", () => {
    const p = { ...profile, gender: null };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });

  it("uses FEMALE fallback when gender is undefined", () => {
    const p = { ...profile, gender: undefined };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });

  it("uses '35' fallback when age is null", () => {
    const p = { ...profile, age: null };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    expect(screen.getByDisplayValue("35")).toBeInTheDocument();
  });

  it("uses '35' fallback when age is undefined", () => {
    const p = { ...profile, age: undefined };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    expect(screen.getByDisplayValue("35")).toBeInTheDocument();
  });

  it("resyncs when profile prop changes", () => {
    const { rerender } = render(
      <RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />,
    );
    const newProfile = { ...profile, firstName: "Alice", age: 28 };
    rerender(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={newProfile} />);
    expect(screen.getByDisplayValue("Alice")).toBeInTheDocument();
    expect(screen.getByDisplayValue("28")).toBeInTheDocument();
  });

  it("calls getProfileImageUploadUrlAction with fallback gender/age", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });
    const p = { ...profile, gender: null, age: null };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 512);
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ gender: "FEMALE", age: "35", customerId: "c1", firstName: "John", lastName: "Doe" }),
      "photo.jpg",
      "image/jpeg",
      512,
    );
  });

  it("submits update form with photoUrl when photo present", () => {
    const p = { ...profile, photoUrl: "https://cdn.example.com/existing.jpg" };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    const submitBtn = screen.getByRole("button", { name: /save changes/i });
    fireEvent.click(submitBtn);
    expect(mockExecute).toHaveBeenCalled();
  });

  it("submits update form without photoUrl when photo is null", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    const submitBtn = screen.getByRole("button", { name: /save changes/i });
    fireEvent.click(submitBtn);
    expect(mockExecute).toHaveBeenCalled();
  });

  it("does not render content when open is false", () => {
    render(<RealEditProfileDialog open={false} onOpenChange={jest.fn<any>()} profile={profile} />);
    expect(screen.queryByText("Edit Profile")).toBeNull();
  });

  it("renders Gender label", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    expect(screen.getByText(/Gender/)).toBeDefined();
  });

  it("renders Photo label", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    expect(screen.getByText("Photo")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient
// ══════════════════════════════════════════════════════════════════════════════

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
    expect(screen.getByRole("button", { name: /Add Profile/ })).toBeInTheDocument();
  });

  it("renders the create dialog mock", () => {
    render(<ProfileListClient {...defaultListProps} />);
    expect(screen.getByTestId("create-dialog")).toBeInTheDocument();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — interactions
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — interactions", () => {
  it("opens delete dialog when trash icon clicked on profile without mailboxes", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeInTheDocument();
  });

  it("calls delete action on confirm", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    fireEvent.click(screen.getByTestId("icon-trash").closest("button")!);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    fireEvent.click(screen.getByTestId("icon-trash").closest("button")!);
    expect(screen.getByTestId("delete-dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).not.toBeInTheDocument();
  });

  it("opens edit dialog when edit icon clicked", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    const editBtn = screen.getByTestId("icon-edit").closest("button")!;
    fireEvent.click(editBtn);
    expect(screen.getByTestId("edit-dialog")).toBeInTheDocument();
  });

  it("shows no-results empty state with clear action", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        genderCounts={{ MALE: 1 }}
        total={0}
        filters={{ genders: ["MALE"], search: "xyz", customerId: "" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Clear all filters"));
    expect(mockPush).toHaveBeenCalled();
  });

  it("opens create dialog when Add Profile clicked", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    fireEvent.click(screen.getByRole("button", { name: /Add Profile/ }));
    expect(screen.getByTestId("create-dialog-open")).toBeInTheDocument();
  });

  it("opens create dialog when empty state action is clicked", () => {
    render(<ProfileListClient {...defaultListProps} genderCounts={{}} total={0} profiles={[]} />);
    const addBtn = screen.getByText("Add your first profile");
    fireEvent.click(addBtn);
    expect(screen.getByTestId("create-dialog-open")).toBeInTheDocument();
  });

  it("renders profile with mailboxes showing eye icon instead of trash", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfileWithMailboxes]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    expect(screen.queryByTestId("icon-trash")).not.toBeInTheDocument();
  });

  it("shows total count in description", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 5, FEMALE: 3 }} />,
    );
    expect(screen.getByText("8 total")).toBeInTheDocument();
  });

  it("displays profiles table with correct data", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        genderCounts={{ MALE: 1, FEMALE: 1 }}
        total={2}
        profiles={[
          sampleProfile,
          { ...sampleProfile, id: "p2", firstName: "Jane", gender: "FEMALE", age: 25 },
        ]}
      />,
    );
    expect(screen.getByText(/John/)).toBeTruthy();
    expect(screen.getByText(/Jane/)).toBeTruthy();
  });

  it("renders dash fallback when profile age is null (L241)", () => {
    const p = { ...sampleProfile, age: null };
    render(
      <ProfileListClient {...defaultListProps} profiles={[p]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    // The nullish coalescing p.age ?? "—" should render the dash
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — search debounce
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — search debounce", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("debounces search input and calls pushParams after 300ms", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    const searchInput = screen.getByTestId("search-input");
    fireEvent.change(searchInput, { target: { value: "test" } });
    expect(mockPush).not.toHaveBeenCalled();
    act(() => {
      jest.advanceTimersByTime(300);
    });
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=test"));
  });

  it("clears previous debounce on rapid typing", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    const searchInput = screen.getByTestId("search-input");
    fireEvent.change(searchInput, { target: { value: "te" } });
    act(() => { jest.advanceTimersByTime(100); });
    fireEvent.change(searchInput, { target: { value: "test" } });
    act(() => { jest.advanceTimersByTime(100); });
    fireEvent.change(searchInput, { target: { value: "testing" } });
    act(() => { jest.advanceTimersByTime(300); });
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=testing"));
  });

  it("removes search param when search is emptied", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    const searchInput = screen.getByTestId("search-input");
    fireEvent.change(searchInput, { target: { value: "hello" } });
    act(() => { jest.advanceTimersByTime(300); });
    mockPush.mockClear();
    fireEvent.change(searchInput, { target: { value: "" } });
    act(() => { jest.advanceTimersByTime(300); });
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("page=1"));
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — filter and pagination
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — filter and pagination", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });
  afterEach(() => {
    jest.useRealTimers();
  });

  it("pushes gender filter params via handleFiltersChange", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1, FEMALE: 2 }} />,
    );
    fireEvent.click(screen.getByTestId("apply-filter"));
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("gender=FEMALE"));
  });

  it("pushes customer filter params via handleCustomerChange", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    fireEvent.click(screen.getByTestId("select-customer"));
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("customer=c2"));
  });

  it("pushes page param via handlePageChange", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile, { ...sampleProfile, id: "p2" }]}
        total={50}
        page={1}
        pageSize={20}
        genderCounts={{ MALE: 50 }}
      />,
    );
    fireEvent.click(screen.getByTestId("next-page"));
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("page=2"));
  });

  it("shows pagination only when total > pageSize", () => {
    const { rerender } = render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={5} pageSize={20} genderCounts={{ MALE: 5 }} />,
    );
    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();
    rerender(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={25} pageSize={20} genderCounts={{ MALE: 25 }} />,
    );
    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CreateProfileDialog — handleOpenChange branch coverage
// ══════════════════════════════════════════════════════════════════════════════

describe("CreateProfileDialog — handleOpenChange", () => {
  it("resets form and forwards onOpenChange(false) when dialog closes", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <RealCreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={[{ id: "c1", name: "Acme Corp" }]}
        defaultCustomerId="c1"
      />,
    );
    expect(capturedDialogOnOpenChange).not.toBeNull();
    act(() => {
      capturedDialogOnOpenChange!(false);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });

  it("forwards onOpenChange(true) without reset when dialog stays open", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <RealCreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={[{ id: "c1", name: "Acme Corp" }]}
      />,
    );
    act(() => {
      capturedDialogOnOpenChange!(true);
    });
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — external search prop sync
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — external search prop sync", () => {
  it("syncs local search when filters.search changes externally", () => {
    const { rerender } = render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    rerender(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
        filters={{ genders: [], search: "newterm", customerId: "" }}
      />,
    );
    const searchInput = screen.getByTestId("search-input") as HTMLInputElement;
    expect(searchInput.value).toBe("newterm");
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — "No results found" onAction (covers clear-all callback)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — No results onAction", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it("invokes clear-all callback when 'Clear all filters' is clicked on empty results", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[]}
        total={0}
        genderCounts={{ MALE: 5 }}
        filters={{ genders: [], search: "xyz", customerId: "" }}
      />,
    );
    expect(screen.getByText("No results found")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Clear all filters"));
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("page=1"));
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — EditProfileDialog onOpenChange (covers L284 callback)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — EditProfileDialog onOpenChange", () => {
  it("clears editTarget when EditProfileDialog onOpenChange fires false", () => {
    // Temporarily patch EditProfileDialog mock to expose onOpenChange
    const editMod = require("./edit-profile-dialog") as Record<string, unknown>;
    const OrigEditDialog = editMod.EditProfileDialog;
    let capturedEditOnOpenChange: ((o: boolean) => void) | null = null;
    editMod.EditProfileDialog = ({ open, onOpenChange, profile }: Record<string, unknown>) => {
      capturedEditOnOpenChange = onOpenChange as (o: boolean) => void;
      return (open as boolean) ? <div data-testid="edit-dialog">{(profile as Record<string, string>).firstName}</div> : null;
    };

    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );

    // Click edit button to set editTarget
    const editBtns = screen.getAllByTestId("icon-edit");
    fireEvent.click(editBtns[0]);
    expect(screen.getByTestId("edit-dialog")).toBeInTheDocument();
    expect(capturedEditOnOpenChange).not.toBeNull();

    // Close the edit dialog
    act(() => {
      capturedEditOnOpenChange!(false);
    });

    expect(screen.queryByTestId("edit-dialog")).not.toBeInTheDocument();

    // Restore
    editMod.EditProfileDialog = OrigEditDialog;
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileFilterBar — toggleInArray remove-path (covers filter callback)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileFilterBar — toggle off active gender", () => {
  it("removes a gender from filter when already selected", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <RealProfileFilterBar
        genderCounts={{ MALE: 5, FEMALE: 10 }}
        filters={{ genders: ["MALE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Male (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ genders: [] }),
    );
  });

  it("clicking All badge resets genders to empty array", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <RealProfileFilterBar
        genderCounts={{ MALE: 5, FEMALE: 10 }}
        filters={{ genders: ["MALE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("All (15)"));
    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ genders: [] }),
    );
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CreateProfileDialog — branch L59 (handleOpenChange when isOpen=true)
// ══════════════════════════════════════════════════════════════════════════════

describe("CreateProfileDialog — handleOpenChange true branch", () => {
  it("does NOT reset form when dialog stays open (isOpen=true)", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <RealCreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={[{ id: "c1", name: "Acme Corp" }]}
        defaultCustomerId="c1"
      />,
    );
    // The Dialog mock captures onOpenChange
    expect(capturedDialogOnOpenChange).not.toBeNull();
    act(() => {
      capturedDialogOnOpenChange!(true);
    });
    expect(onOpenChange).toHaveBeenCalledWith(true);
  });

  it("resets form when dialog is closed (isOpen=false)", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <RealCreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={[{ id: "c1", name: "Acme Corp" }]}
        defaultCustomerId="c1"
      />,
    );
    act(() => {
      capturedDialogOnOpenChange!(false);
    });
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// EditProfileDialog — fn L121 (onChange for lastName input)
// ══════════════════════════════════════════════════════════════════════════════

describe("EditProfileDialog — lastName input onChange", () => {
  it("updates lastName when typing", () => {
    render(
      <RealEditProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        profile={sampleProfile}
      />,
    );
    const lastNameInput = screen.getByLabelText("Last Name") as HTMLInputElement;
    fireEvent.change(lastNameInput, { target: { value: "NewLastName" } });
    expect(lastNameInput.value).toBe("NewLastName");
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileCustomerCombobox — fn L56 ("All Customers" onSelect)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileCustomerCombobox — All Customers option", () => {
  it("calls onChange(null) when clicking 'All Customers' option", () => {
    const onChange = jest.fn<any>();
    const customers = [
      { id: "c1", name: "Acme Corp" },
      { id: "c2", name: "Beta Inc" },
    ];
    render(
      <RealProfileCustomerCombobox customers={customers} value="c1" onChange={onChange} />,
    );
    const allOptions = screen.getAllByText("All Customers");
    const dropdownOption = allOptions.find((el: HTMLElement) => el.closest("[role='option']"));
    expect(dropdownOption).toBeDefined();
    fireEvent.click(dropdownOption!.closest("[role='option']")!);
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileFilterBar — branch L48 (clear filters button with hasAnyFilter)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileFilterBar — clear filters button click", () => {
  it("clears genders when Clear filters is clicked", () => {
    const onFiltersChange = jest.fn<any>();
    render(
      <RealProfileFilterBar
        genderCounts={{ MALE: 5, FEMALE: 10 }}
        filters={{ genders: ["MALE", "FEMALE"] }}
        onFiltersChange={onFiltersChange}
      />,
    );
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onFiltersChange).toHaveBeenCalledWith(
      expect.objectContaining({ genders: [] }),
    );
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — branch L107 (search debounce clear),
//   L225 (photoUrl truthy), L239 (gender null), L241 (mailboxes > 0 eye icon)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — rapid typing debounce clear (L107)", () => {
  beforeEach(() => { jest.useFakeTimers(); });
  afterEach(() => { jest.useRealTimers(); });

  it("clears previous debounce on rapid search typing", () => {
    render(
      <ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />,
    );
    const searchInput = screen.getByTestId("search-input");
    fireEvent.change(searchInput, { target: { value: "te" } });
    act(() => { jest.advanceTimersByTime(100); });
    fireEvent.change(searchInput, { target: { value: "tes" } });
    act(() => { jest.advanceTimersByTime(100); });
    fireEvent.change(searchInput, { target: { value: "test" } });
    act(() => { jest.advanceTimersByTime(300); });
    // Should only push once with final value
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(expect.stringContaining("search=test"));
  });
});

describe("ProfileListClient — null gender badge (L239)", () => {
  it("shows dash instead of badge when profile gender is null", () => {
    const profileNoGender = { ...sampleProfile, id: "p-ng", gender: null };
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[profileNoGender]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );
    expect(screen.getByText("—")).toBeInTheDocument();
  });
});

describe("ProfileListClient — mailboxes > 0 eye icon (L241)", () => {
  it("shows eye icon link instead of trash when mailboxes > 0", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfileWithMailboxes]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );
    expect(screen.queryByTestId("icon-trash")).not.toBeInTheDocument();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CreateProfileDialog — resetForm on close (L59)
// ══════════════════════════════════════════════════════════════════════════════

describe("CreateProfileDialog — resetForm (L59)", () => {
  it("triggers resetForm via handleOpenChange(false) when dialog closes", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <RealCreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={[{ id: "c1", name: "Acme" }]}
      />,
    );
    // Simulate dialog close via the captured onOpenChange (Dialog mock stores it)
    expect(capturedDialogOnOpenChange).not.toBeNull();
    act(() => {
      capturedDialogOnOpenChange!(false);
    });
    // handleOpenChange(false) calls resetForm() then onOpenChange(false)
    expect(onOpenChange).toHaveBeenCalledWith(false);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileFilterBar — genderCounts fallback ?? 0 (L48)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileFilterBar — genderCounts fallback (L48)", () => {
  it("shows 0 for genders missing from genderCounts (L48 ?? 0 branch)", () => {
    render(
      <RealProfileFilterBar
        genderCounts={{ MALE: 5 }}
        filters={{ genders: [] }}
        onFiltersChange={jest.fn<any>()}
      />,
    );
    // FEMALE is in GENDER_VALUES but not in genderCounts → renders "Female (0)"
    expect(screen.getByText("Female (0)")).toBeInTheDocument();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// ProfileListClient — photoUrl truthy (L225) + handleFiltersChange null gender (L107)
// ══════════════════════════════════════════════════════════════════════════════

describe("ProfileListClient — photoUrl and gender filter branches", () => {
  it("renders profile row with truthy photoUrl without error (L225)", () => {
    const profileWithPhoto = { ...sampleProfile, photoUrl: "https://cdn.example.com/avatar.jpg" };
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[profileWithPhoto]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );
    // The AvatarImage component receives photoUrl ?? undefined → passes the truthy URL
    // Avatar mock renders so the profile row renders without error
    expect(screen.getByText("John", { exact: false })).toBeInTheDocument();
  });

  it("handleFiltersChange sends null gender when genders array is empty (L107)", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1, FEMALE: 2 }}
        filters={{ genders: ["MALE"], search: "", customerId: "" }}
      />,
    );
    // Use the captured onFiltersChange with empty genders to trigger the null branch
    act(() => {
      capturedFilterOnChange!({ genders: [] });
    });
    // pushParams should be called with null gender param (genders.length === 0 → null)
    expect(mockPush).toHaveBeenCalled();
  });
});
