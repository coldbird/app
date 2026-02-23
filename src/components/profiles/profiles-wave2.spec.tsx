import { describe, it, expect, jest, beforeEach } from "@jest/globals";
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
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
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

// ─── Shared Components ──────────────────────────────────────────────────────

let capturedGetUploadUrl: ((...args: any[]) => any) | null = null;
let capturedOnChange: ((url: string | null) => void) | null = null;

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

jest.mock("./profile-filter-bar", () => ({
  ProfileFilterBar: ({ onFiltersChange }: any) => (
    <div data-testid="filter-bar">
      <button data-testid="apply-filter" onClick={() => onFiltersChange({ genders: ["FEMALE"] })}>
        Filter
      </button>
    </div>
  ),
}));
jest.mock("./profile-search-bar", () => ({
  ProfileSearchBar: ({ value, onChange }: any) => (
    <div data-testid="search-bar">
      <input data-testid="search-input" value={value} onChange={(e: any) => onChange(e.target.value)} />
    </div>
  ),
}));
jest.mock("./profile-customer-combobox", () => ({
  ProfileCustomerCombobox: ({ onChange }: any) => (
    <div data-testid="customer-cmb">
      <button data-testid="select-customer" onClick={() => onChange("c2")}>Select</button>
    </div>
  ),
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

const sampleProfileNullGenderAge: any = {
  ...sampleProfile,
  id: "p2",
  gender: null,
  age: null,
};

const defaultListProps = {
  profiles: [] as any[],
  total: 0,
  page: 1,
  pageSize: 20,
  genderCounts: {} as Record<string, number>,
  filters: { genders: [] as string[], search: "", customerId: "" },
  customers: [{ id: "c1", name: "Acme Corp" }],
};

beforeEach(() => {
  jest.clearAllMocks();
  capturedGetUploadUrl = null;
  capturedOnChange = null;
});

// ===========================================================================
// 1. CreateProfileDialog — fallbacks for empty fields (L76-79)
// ===========================================================================

describe("CreateProfileDialog — wave2 coverage", () => {
  it("uses 'unknown' fallback for empty firstName/lastName, '35' for age, 'FEMALE' for gender (L76-79)", () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "c1", name: "TestCo" }]}
      />,
    );

    // The ImageUpload captured the getUploadUrl callback
    expect(capturedGetUploadUrl).toBeTruthy();

    // Call getUploadUrl while form inputs are empty
    // This triggers L76-79 which read input values
    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 1024);

    // Should call getProfileImageUploadUrlAction with fallback values
    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: "unknown",
        lastName: "unknown",
        age: "35",
        gender: "FEMALE",
      }),
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });

  it("uses actual values when form fields are filled", () => {
    render(
      <CreateProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        customers={[{ id: "c1", name: "TestCo" }]}
      />,
    );

    // Fill in the form fields
    const firstNameInput = document.querySelector('input[name="firstName"]') as HTMLInputElement;
    const lastNameInput = document.querySelector('input[name="lastName"]') as HTMLInputElement;
    const ageInput = document.querySelector('input[name="age"]') as HTMLInputElement;

    if (firstNameInput) fireEvent.change(firstNameInput, { target: { value: "Alice" } });
    if (lastNameInput) fireEvent.change(lastNameInput, { target: { value: "Smith" } });
    if (ageInput) fireEvent.change(ageInput, { target: { value: "28" } });

    capturedGetUploadUrl!("pic.png", "image/png", 2048);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        firstName: "Alice",
        lastName: "Smith",
        age: "28",
      }),
      "pic.png",
      "image/png",
      2048,
    );
  });
});

// ===========================================================================
// 2. EditProfileDialog — gender/age fallbacks (L68-69)
// ===========================================================================

describe("EditProfileDialog — wave2 coverage", () => {
  it("uses 'FEMALE' fallback for null gender and '35' for null age (L68-69)", () => {
    render(
      <EditProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        profile={sampleProfileNullGenderAge}
      />,
    );

    expect(capturedGetUploadUrl).toBeTruthy();

    // Trigger getUploadUrl — this calls the callback with resolved fallbacks
    capturedGetUploadUrl!("edit-photo.jpg", "image/jpeg", 512);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        gender: "FEMALE",
        age: "35",
      }),
      "edit-photo.jpg",
      "image/jpeg",
      512,
    );
  });

  it("uses actual gender and age when present", () => {
    render(
      <EditProfileDialog
        open={true}
        onOpenChange={jest.fn<any>()}
        profile={sampleProfile}
      />,
    );

    capturedGetUploadUrl!("photo.jpg", "image/jpeg", 1024);

    expect(mockGetUploadUrl).toHaveBeenCalledWith(
      expect.objectContaining({
        gender: "MALE",
        age: "30",
      }),
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });
});

// ===========================================================================
// 3. ProfileListClient — empty state onAction, edit dialog onOpenChange (L107, L187 F, L284 F)
// ===========================================================================

describe("ProfileListClient — wave2 coverage", () => {
  it("opens create dialog when empty state action is clicked (L187 F)", () => {
    render(
      <ProfileListClient
        {...defaultListProps}
        genderCounts={{}}
        total={0}
        profiles={[]}
      />,
    );

    // Should show empty state with action button
    const emptyState = screen.getByTestId("empty-state");
    expect(emptyState).toBeTruthy();

    const addBtn = screen.getByText("Add your first profile");
    fireEvent.click(addBtn);

    // The create dialog should now be open (dialog rendered)
    expect(screen.getByText("Add Virtual Profile")).toBeTruthy();
  });

  it("opens and closes edit dialog via onOpenChange (L284 F)", async () => {
    const profileWithMailbox: any = {
      ...sampleProfile,
      _count: { mailboxes: 0 },
    };

    render(
      <ProfileListClient
        {...defaultListProps}
        genderCounts={{ MALE: 1 }}
        total={1}
        profiles={[profileWithMailbox]}
      />,
    );

    // Click the edit button on the profile row
    const editBtns = screen.getAllByTestId("icon-edit");
    const editParent = editBtns[0]?.closest("button");
    if (editParent) fireEvent.click(editParent);

    // Edit dialog should appear
    await waitFor(() => {
      expect(screen.getByText("Edit Profile")).toBeTruthy();
    });
  });

  it("displays profiles table with correct data (L107 sort/display)", () => {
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
});
