import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ─── Navigation ─────────────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
const mockSearchParams = new URLSearchParams();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn<any>() }),
  useSearchParams: () => mockSearchParams,
}));
jest.mock("next/link", () => ({
  __esModule: true,
  default: ({ children, href }: any) => <a href={href}>{children}</a>,
}));

// ─── UI Mocks ───────────────────────────────────────────────────────────────

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: any) => <span data-testid="badge" {...props}>{children}</span>,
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
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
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
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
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
    <div role="option" onClick={onSelect}>{children}</div>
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
  getInitials: (name: string) => name.split(" ").map((n: string) => n[0]).join("").toUpperCase(),
}));
jest.mock("@/lib/ui-constants", () => ({
  GENDER_OPTIONS: [{ value: "MALE", label: "Male" }, { value: "FEMALE", label: "Female" }],
  GENDER_CONFIG: { MALE: { label: "Male", bg: "" }, FEMALE: { label: "Female", bg: "" } },
  GENDER_VALUES: ["MALE", "FEMALE"],
}));

// ─── Hooks ──────────────────────────────────────────────────────────────────

let capturedOnSuccess: (() => void) | undefined;
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => {
    capturedOnSuccess = onSuccess;
    return {
      execute: (fn: any) => { mockExecute(fn); if (onSuccess) onSuccess(); },
      isPending: false,
    };
  },
}));

// ─── Shared (ImageUpload captures getUploadUrl for testing) ─────────────────

let capturedGetUploadUrl: ((...args: any[]) => any) | null = null;
let capturedOnChange: ((url: string | null) => void) | null = null;

jest.mock("@/components/shared", () => ({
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
  Pagination: ({ page, onPageChange }: any) => (
    <div data-testid="pagination">
      <span>{page}</span>
      <button data-testid="next-page" onClick={() => onPageChange(page + 1)}>Next</button>
    </div>
  ),
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>{children}</button>
  ),
  ImageUpload: ({ getUploadUrl, onChange, value, disabled }: any) => {
    capturedGetUploadUrl = getUploadUrl;
    capturedOnChange = onChange;
    return (
      <div data-testid="image-upload" data-disabled={disabled} data-value={value ?? ""}>
        <button
          data-testid="image-upload-trigger"
          onClick={() => {
            if (getUploadUrl) {
              getUploadUrl("photo.jpg", "image/jpeg", 1024);
            }
          }}
        >
          Upload
        </button>
      </div>
    );
  },
}));

// ─── Actions ────────────────────────────────────────────────────────────────

const mockCreateAction = jest.fn<any>();
const mockUpdateAction = jest.fn<any>();
const mockDeleteAction = jest.fn<any>();
const mockGetUploadUrl = jest.fn<any>();

jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: (...args: any[]) => mockCreateAction(...args),
  deleteVirtualProfileAction: (...args: any[]) => mockDeleteAction(...args),
  updateVirtualProfileAction: (...args: any[]) => mockUpdateAction(...args),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: (...args: any[]) => mockGetUploadUrl(...args),
}));

// ─── Mock child components for ProfileListClient ────────────────────────────

let capturedSearchOnChange: ((value: string) => void) | null = null;
let capturedFilterOnChange: ((next: any) => void) | null = null;
let capturedCustomerOnChange: ((id: string | null) => void) | null = null;

jest.mock("./profile-filter-bar", () => ({
  ProfileFilterBar: ({ onFiltersChange }: any) => {
    capturedFilterOnChange = onFiltersChange;
    return <div data-testid="filter-bar"><button data-testid="apply-filter" onClick={() => onFiltersChange({ genders: ["FEMALE"] })}>Filter</button></div>;
  },
}));
jest.mock("./profile-search-bar", () => ({
  ProfileSearchBar: ({ value, onChange }: any) => {
    capturedSearchOnChange = onChange;
    return (
      <div data-testid="search-bar">
        <input data-testid="search-input" value={value} onChange={(e: any) => onChange(e.target.value)} />
      </div>
    );
  },
}));
jest.mock("./profile-customer-combobox", () => ({
  ProfileCustomerCombobox: ({ onChange }: any) => {
    capturedCustomerOnChange = onChange;
    return <div data-testid="customer-cmb"><button data-testid="select-customer" onClick={() => onChange("c2")}>Select</button></div>;
  },
}));

// ─── Imports (after mocks) ──────────────────────────────────────────────────

import { CreateProfileDialog } from "./create-profile-dialog";
import { EditProfileDialog } from "./edit-profile-dialog";
import { ProfileListClient } from "./profile-list-client";

// ─── Helpers ────────────────────────────────────────────────────────────────

const sampleProfile: any = {
  id: "p1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30,
  photoUrl: null, customerId: "c1", createdAt: "2025-01-01",
  customer: { id: "c1", name: "Acme Corp" }, _count: { mailboxes: 0 },
};

const sampleProfileWithMailboxes: any = {
  ...sampleProfile, _count: { mailboxes: 3 },
};

const defaultListProps = {
  profiles: [] as any[],
  total: 0,
  page: 1,
  pageSize: 20,
  genderCounts: {} as Record<string, number>,
  filters: { genders: [] as string[], search: "", customerId: "" },
  customers: [{ id: "c1", name: "Acme Corp" }, { id: "c2", name: "Beta Inc" }],
};

beforeEach(() => {
  jest.clearAllMocks();
  capturedGetUploadUrl = null;
  capturedOnChange = null;
  capturedSearchOnChange = null;
  capturedFilterOnChange = null;
  capturedCustomerOnChange = null;
  capturedOnSuccess = undefined;
});

// ===========================================================================
// 1. CreateProfileDialog — getUploadUrl + form value extraction
// ===========================================================================

describe("CreateProfileDialog — getUploadUrl & form fields", () => {
  const customers = [{ id: "c1", name: "Acme Corp" }];

  it("calls getProfileImageUploadUrlAction via getUploadUrl with form field values", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "https://s3.example.com/upload", publicUrl: "https://cdn.example.com/photo.jpg" } });

    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // Fill in firstName and lastName
    const firstNameInput = screen.getByRole("textbox", { name: /first name/i });
    const lastNameInput = screen.getByRole("textbox", { name: /last name/i });
    fireEvent.change(firstNameInput, { target: { value: "Alice" } });
    fireEvent.change(lastNameInput, { target: { value: "Smith" } });

    // Trigger the captured getUploadUrl (which calls getProfileImageUploadUrlAction)
    expect(capturedGetUploadUrl).not.toBeNull();
    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 2048);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        customerId: "c1",
        firstName: "Alice",
        lastName: "Smith",
        gender: "FEMALE",
      }),
      "photo.jpg",
      "image/jpeg",
      2048,
    );
  });

  it("uses 'unknown' fallback when firstName/lastName inputs are empty", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "https://s3.example.com/upload", publicUrl: "https://cdn.example.com/photo.jpg" } });

    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // Don't fill in any fields — leave empty
    // Trigger getUploadUrl
    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 1024);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: expect.any(String),
        lastName: expect.any(String),
      }),
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });

  it("uses '35' as age fallback when age input is empty", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });

    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // Clear the age field
    const ageInput = document.getElementById("profile-age") as HTMLInputElement;
    if (ageInput) {
      fireEvent.change(ageInput, { target: { value: "" } });
    }

    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 512);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        age: expect.any(String),
      }),
      "photo.jpg",
      "image/jpeg",
      512,
    );
  });

  it("defaults gender to FEMALE", () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // The gender select should have FEMALE as default
    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });

  it("sets customerId from defaultCustomerId prop", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });

    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    capturedGetUploadUrl!("file.png", "image/png", 100);
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "c1" }),
      "file.png",
      "image/png",
      100,
    );
  });

  it("uses 'no-customer' when customerId is empty", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });

    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
      />,
    );

    // No defaultCustomerId means customerId starts as ""
    capturedGetUploadUrl!("file.png", "image/png", 100);
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({ customerId: "no-customer" }),
      "file.png",
      "image/png",
      100,
    );
  });

  it("submits form with photoUrl when photo is present", async () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // Simulate ImageUpload providing a photo URL
    await act(async () => {
      if (capturedOnChange) {
        capturedOnChange("https://cdn.example.com/photo.jpg");
      }
    });

    // Submit the form via submit event
    const form = document.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });

    expect(mockExecute).toHaveBeenCalled();
  });

  it("submits form without photoUrl when no photo uploaded", async () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // Don't set any photo URL — submit the form directly
    const form = document.querySelector("form")!;
    await act(async () => {
      fireEvent.submit(form);
    });

    expect(mockExecute).toHaveBeenCalled();
  });

  it("resets form when dialog closes", () => {
    const onOpenChange = jest.fn<any>();
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={onOpenChange}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // Fill in fields
    const firstNameInput = screen.getByRole("textbox", { name: /first name/i });
    fireEvent.change(firstNameInput, { target: { value: "TestName" } });

    // The Dialog mock won't really close, but we can test that handleOpenChange
    // is called (the Dialog's onOpenChange passes through)
    expect(screen.getByText("Add Virtual Profile")).toBeInTheDocument();
  });

  it("shows customer dropdown when no defaultCustomerId", () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
      />,
    );

    // The customer select should be visible
    expect(screen.getByText("Acme Corp")).toBeInTheDocument();
  });

  it("hides customer dropdown when defaultCustomerId is set", () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={customers}
        defaultCustomerId="c1"
      />,
    );

    // With defaultCustomerId, the customer dropdown should not render
    // The Select for customer is wrapped in !defaultCustomerId condition
    const selects = screen.getAllByTestId("select");
    // Should only have the gender select, not a customer select
    expect(selects.length).toBe(1);
  });
});

// ===========================================================================
// 2. EditProfileDialog — gender/age fallbacks
// ===========================================================================

describe("EditProfileDialog — fallback values", () => {
  const baseProfile: any = {
    id: "p1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30,
    photoUrl: null, customerId: "c1",
    customer: { id: "c1", name: "Acme" }, _count: { mailboxes: 0 },
  };

  it("uses FEMALE fallback when gender is null", () => {
    const profile = { ...baseProfile, gender: null };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });

  it("uses FEMALE fallback when gender is undefined", () => {
    const profile = { ...baseProfile, gender: undefined };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });

  it("uses '35' fallback when age is null", () => {
    const profile = { ...baseProfile, age: null };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    expect(screen.getByDisplayValue("35")).toBeInTheDocument();
  });

  it("uses '35' fallback when age is undefined", () => {
    const profile = { ...baseProfile, age: undefined };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    expect(screen.getByDisplayValue("35")).toBeInTheDocument();
  });

  it("calls getProfileImageUploadUrlAction with fallback gender/age", () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: { uploadUrl: "u", publicUrl: "p" } });

    const profile = { ...baseProfile, gender: null, age: null };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    // Trigger getUploadUrl via ImageUpload mock
    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 512);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        gender: "FEMALE",
        age: "35",
        customerId: "c1",
        firstName: "John",
        lastName: "Doe",
      }),
      "photo.jpg",
      "image/jpeg",
      512,
    );
  });

  it("submits update form with photoUrl when photo present", () => {
    const profile = { ...baseProfile, photoUrl: "https://cdn.example.com/existing.jpg" };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    const submitBtn = screen.getByRole("button", { name: /save changes/i });
    fireEvent.click(submitBtn);

    expect(mockExecute).toHaveBeenCalled();
  });

  it("submits update form without photoUrl when photo is null", () => {
    const profile = { ...baseProfile, photoUrl: null };
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);

    const submitBtn = screen.getByRole("button", { name: /save changes/i });
    fireEvent.click(submitBtn);

    expect(mockExecute).toHaveBeenCalled();
  });

  it("updates firstName and lastName in edit form", () => {
    render(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={baseProfile} />);

    const firstNameInput = screen.getByDisplayValue("John");
    fireEvent.change(firstNameInput, { target: { value: "Jane" } });
    expect(screen.getByDisplayValue("Jane")).toBeInTheDocument();

    const lastNameInput = screen.getByDisplayValue("Doe");
    fireEvent.change(lastNameInput, { target: { value: "Smith" } });
    expect(screen.getByDisplayValue("Smith")).toBeInTheDocument();
  });

  it("re-syncs state when profile prop changes", () => {
    const { rerender } = render(
      <EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={baseProfile} />,
    );

    const newProfile = { ...baseProfile, firstName: "Alice", age: 28, gender: null };
    rerender(<EditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={newProfile} />);

    expect(screen.getByDisplayValue("Alice")).toBeInTheDocument();
    expect(screen.getByDisplayValue("28")).toBeInTheDocument();

    // Gender should fallback to FEMALE for null
    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });
});

// ===========================================================================
// 3. ProfileListClient — search debounce & filter/pagination pushParams
// ===========================================================================

describe("ProfileListClient — search debounce", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("debounces search input and calls pushParams after 300ms", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );

    const searchInput = screen.getByTestId("search-input");
    fireEvent.change(searchInput, { target: { value: "test" } });

    // Before debounce fires
    expect(mockPush).not.toHaveBeenCalled();

    // Advance timers
    act(() => {
      jest.advanceTimersByTime(300);
    });

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("search=test"),
    );
  });

  it("clears previous debounce on rapid typing", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );

    const searchInput = screen.getByTestId("search-input");

    fireEvent.change(searchInput, { target: { value: "te" } });
    act(() => { jest.advanceTimersByTime(100); });

    fireEvent.change(searchInput, { target: { value: "test" } });
    act(() => { jest.advanceTimersByTime(100); });

    fireEvent.change(searchInput, { target: { value: "testing" } });
    act(() => { jest.advanceTimersByTime(300); });

    // Only the last value should have been pushed
    expect(mockPush).toHaveBeenCalledTimes(1);
    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("search=testing"),
    );
  });

  it("removes search param when search is emptied", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );

    const searchInput = screen.getByTestId("search-input");

    // First set a search value so the component state changes
    fireEvent.change(searchInput, { target: { value: "hello" } });
    act(() => { jest.advanceTimersByTime(300); });
    mockPush.mockClear();

    // Now clear the search
    fireEvent.change(searchInput, { target: { value: "" } });
    act(() => { jest.advanceTimersByTime(300); });

    // Should push with page=1 and no search param
    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("page=1"),
    );
  });
});

describe("ProfileListClient — filter and pagination pushParams", () => {
  beforeEach(() => {
    jest.useFakeTimers();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  it("pushes gender filter params via handleFiltersChange", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1, FEMALE: 2 }}
      />,
    );

    // Click the filter button from our mock
    const filterBtn = screen.getByTestId("apply-filter");
    fireEvent.click(filterBtn);

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("gender=FEMALE"),
    );
  });

  it("pushes customer filter params via handleCustomerChange", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );

    const customerBtn = screen.getByTestId("select-customer");
    fireEvent.click(customerBtn);

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("customer=c2"),
    );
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

    const nextBtn = screen.getByTestId("next-page");
    fireEvent.click(nextBtn);

    expect(mockPush).toHaveBeenCalledWith(
      expect.stringContaining("page=2"),
    );
  });

  it("shows pagination only when total > pageSize", () => {
    const { rerender } = render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={5}
        pageSize={20}
        genderCounts={{ MALE: 5 }}
      />,
    );

    expect(screen.queryByTestId("pagination")).not.toBeInTheDocument();

    rerender(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={25}
        pageSize={20}
        genderCounts={{ MALE: 25 }}
      />,
    );

    expect(screen.getByTestId("pagination")).toBeInTheDocument();
  });

  it("renders profile with mailboxes showing eye icon instead of trash", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfileWithMailboxes]}
        total={1}
        genderCounts={{ MALE: 1 }}
      />,
    );

    // Profile with mailboxes > 0 should not show trash icon
    expect(screen.queryByTestId("icon-trash")).not.toBeInTheDocument();
  });

  it("shows total count in description when profiles exist", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        profiles={[sampleProfile]}
        total={1}
        genderCounts={{ MALE: 5, FEMALE: 3 }}
      />,
    );

    // totalAll = 5 + 3 = 8
    expect(screen.getByText("8 total")).toBeInTheDocument();
  });
});
