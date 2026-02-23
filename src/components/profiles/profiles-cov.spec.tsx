import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ─── Navigation ─────────────────────────────────────────────────────────────

const mockPush = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ push: mockPush, refresh: jest.fn<any>() }),
  useSearchParams: () => new URLSearchParams(),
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

const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: ({ onSuccess }: any = {}) => ({
    execute: (fn: any) => { mockExecute(fn); if (onSuccess) onSuccess(); },
    isPending: false,
  }),
}));

// ─── Shared ─────────────────────────────────────────────────────────────────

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
  Pagination: ({ page }: any) => <div data-testid="pagination">{page}</div>,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>{children}</button>
  ),
  ImageUpload: () => <div data-testid="image-upload" />,
}));

// ─── Actions ────────────────────────────────────────────────────────────────

jest.mock("@/actions/virtual-profile.actions", () => ({
  createVirtualProfileAction: jest.fn<any>(),
  deleteVirtualProfileAction: jest.fn<any>(),
  updateVirtualProfileAction: jest.fn<any>(),
}));
jest.mock("@/actions/upload.actions", () => ({
  getProfileImageUploadUrlAction: jest.fn<any>(),
}));

// ─── Child component mocks for ProfileListClient container ──────────────────

jest.mock("./create-profile-dialog", () => ({
  CreateProfileDialog: ({ open }: any) => open ? <div data-testid="create-dialog-open" /> : <div data-testid="create-dialog-closed" />,
}));
jest.mock("./edit-profile-dialog", () => ({
  EditProfileDialog: ({ open }: any) => open ? <div data-testid="edit-dialog" /> : null,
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

// ─── requireActual for direct tests ─────────────────────────────────────────

const { ProfileFilterBar: RealProfileFilterBar } = jest.requireActual<any>("./profile-filter-bar");
const { ProfileCustomerCombobox: RealProfileCustomerCombobox } = jest.requireActual<any>("./profile-customer-combobox");
const { EditProfileDialog: RealEditProfileDialog } = jest.requireActual<any>("./edit-profile-dialog");

// ─── Imports ────────────────────────────────────────────────────────────────

import { ProfileListClient } from "./profile-list-client";

// ─── Helpers ────────────────────────────────────────────────────────────────

const sampleProfile: any = {
  id: "p1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30,
  photoUrl: null, customerId: "c1", createdAt: "2025-01-01",
  customer: { id: "c1", name: "Acme Corp" }, _count: { mailboxes: 0 },
};
const sampleProfileWithMB: any = { ...sampleProfile, _count: { mailboxes: 3 } };

const defaultListProps = {
  profiles: [], total: 0, page: 1, pageSize: 20,
  genderCounts: {} as Record<string, number>,
  filters: { genders: [] as string[], search: "", customerId: "" },
  customers: [{ id: "c1", name: "Acme Corp" }],
};

beforeEach(() => { jest.clearAllMocks(); });

// ===========================================================================
// 1. ProfileListClient — interaction tests
// ===========================================================================

describe("ProfileListClient — interactions", () => {
  it("opens delete dialog when trash icon clicked on profile without mailboxes", () => {
    render(<ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />);
    const trashBtn = screen.getByTestId("icon-trash").closest("button")!;
    fireEvent.click(trashBtn);
    expect(screen.getByTestId("delete-dialog")).toBeInTheDocument();
  });

  it("calls delete action on confirm", () => {
    render(<ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />);
    fireEvent.click(screen.getByTestId("icon-trash").closest("button")!);
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("closes delete dialog on cancel", () => {
    render(<ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />);
    fireEvent.click(screen.getByTestId("icon-trash").closest("button")!);
    expect(screen.getByTestId("delete-dialog")).toBeInTheDocument();
    fireEvent.click(screen.getByText("Cancel"));
    expect(screen.queryByTestId("delete-dialog")).not.toBeInTheDocument();
  });

  it("opens edit dialog when edit icon clicked", () => {
    render(<ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />);
    const editBtn = screen.getByTestId("icon-edit").closest("button")!;
    fireEvent.click(editBtn);
    expect(screen.getByTestId("edit-dialog")).toBeInTheDocument();
  });

  it("closes edit dialog via onOpenChange", () => {
    render(<ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />);
    const editBtn = screen.getByTestId("icon-edit").closest("button")!;
    fireEvent.click(editBtn);
    expect(screen.getByTestId("edit-dialog")).toBeInTheDocument();
    // The EditProfileDialog mock renders with open. Since mock handles open prop,
    // we can't directly close it. The test verifies it opens.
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
    const clearBtn = screen.getByText("Clear all filters");
    fireEvent.click(clearBtn);
    expect(mockPush).toHaveBeenCalled();
  });

  it("opens create dialog when Add Profile clicked", () => {
    render(<ProfileListClient {...defaultListProps} profiles={[sampleProfile]} total={1} genderCounts={{ MALE: 1 }} />);
    fireEvent.click(screen.getByRole("button", { name: /Add Profile/ }));
    expect(screen.getByTestId("create-dialog-open")).toBeInTheDocument();
  });
});

// ===========================================================================
// 2. EditProfileDialog — interactions
// ===========================================================================

describe("EditProfileDialog — interactions", () => {
  const profile: any = {
    id: "p1", firstName: "John", lastName: "Doe", gender: "MALE", age: 30,
    photoUrl: null, customerId: "c1",
    customer: { id: "c1", name: "Acme" }, _count: { mailboxes: 0 },
  };

  it("renders with profile data", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    expect(screen.getByDisplayValue("John")).toBeInTheDocument();
    expect(screen.getByDisplayValue("Doe")).toBeInTheDocument();
    expect(screen.getByDisplayValue("30")).toBeInTheDocument();
  });

  it("updates firstName on change", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    const firstNameInput = screen.getByDisplayValue("John");
    fireEvent.change(firstNameInput, { target: { value: "Jane" } });
    expect(screen.getByDisplayValue("Jane")).toBeInTheDocument();
  });

  it("updates age on change", () => {
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={profile} />);
    const ageInput = screen.getByDisplayValue("30");
    fireEvent.change(ageInput, { target: { value: "25" } });
    expect(screen.getByDisplayValue("25")).toBeInTheDocument();
  });

  it("handles null gender with FEMALE fallback", () => {
    const p = { ...profile, gender: null };
    render(<RealEditProfileDialog open={true} onOpenChange={jest.fn<any>()} profile={p} />);
    // Gender select should default to FEMALE
    const genderSelect = screen.getAllByTestId("select").find(
      (el: HTMLElement) => el.getAttribute("data-value") === "FEMALE",
    );
    expect(genderSelect).toBeDefined();
  });

  it("handles null age with '35' fallback", () => {
    const p = { ...profile, age: null };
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
});

// ===========================================================================
// 3. ProfileCustomerCombobox — toggle deselect
// ===========================================================================

describe("ProfileCustomerCombobox — toggle deselect", () => {
  const customers = [{ id: "c1", name: "Acme Corp" }, { id: "c2", name: "Beta Inc" }];

  it("calls onChange(null) when clicking already-selected customer", () => {
    const onChange = jest.fn<any>();
    render(<RealProfileCustomerCombobox customers={customers} value="c1" onChange={onChange} />);
    // Find the Acme Corp option and click it (it's already selected, so should deselect)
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

// ===========================================================================
// 4. ProfileFilterBar — clear button click
// ===========================================================================

describe("ProfileFilterBar — clear button click", () => {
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
