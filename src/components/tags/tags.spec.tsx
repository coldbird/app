import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { TagRow, SequencerOption } from "@/types";

// Mock useActionState
let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction]),
  };
});

// Mock next/navigation
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
}));

// Mock sonner
jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// UI mocks
jest.mock("@/components/ui/card", () => ({
  Card: ({ children }: any) => <div data-testid="card">{children}</div>,
  CardContent: ({ children }: any) => <div>{children}</div>,
  CardDescription: ({ children }: any) => <p>{children}</p>,
  CardHeader: ({ children }: any) => <div>{children}</div>,
  CardTitle: ({ children }: any) => <h3>{children}</h3>,
  CardAction: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>,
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
jest.mock("@/components/ui/checkbox", () => ({
  Checkbox: ({ checked, onCheckedChange }: any) => (
    <input
      type="checkbox"
      checked={checked}
      onChange={() => onCheckedChange?.(!checked)}
    />
  ),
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
  Dialog: ({ children }: any) => <div data-testid="dialog">{children}</div>,
  DialogContent: ({ children }: any) => <div>{children}</div>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => (
    <button onClick={onClick}>{children}</button>
  ),
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// Icons
jest.mock("@tabler/icons-react", () => ({
  IconPlus: () => <svg data-testid="icon-plus" />,
  IconTrash: () => <svg data-testid="icon-trash" />,
  IconEdit: () => <svg data-testid="icon-edit" />,
  IconDotsVertical: () => <svg />,
  IconTagOff: () => <svg />,
}));

// Mock shared components
jest.mock("@/components/shared", () => ({
  EmptyState: ({ title, onAction, actionLabel }: any) => (
    <div data-testid="empty-state">
      <p>{title}</p>
      {onAction && <button onClick={onAction}>{actionLabel}</button>}
    </div>
  ),
  ConfirmDeleteDialog: ({ open, title, onConfirm }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <p>{title}</p>
        <button onClick={onConfirm}>Confirm</button>
      </div>
    ) : null,
  SubmitButton: ({ children, isPending, disabled }: any) => (
    <button type="submit" disabled={isPending || disabled}>
      {children}
    </button>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span>{errors[0]}</span> : null,
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Mock actions
jest.mock("@/actions/tag.actions", () => ({
  createTagAction: jest.fn<any>(),
  deleteTagAction: jest.fn<any>(),
  updateTagAction: jest.fn<any>(),
}));

// Mock ui-constants
jest.mock("@/lib/ui-constants", () => ({
  formatSequencerType: (t: string) => t,
}));

// ── Imports under test (AFTER mocks) ──────────────────────────
import { TagTable } from "./tag-table";
import { TagListClient } from "./tag-list-client";
import { CreateTagForm } from "./create-tag-form";
import { EditTagForm } from "./edit-tag-form";

// ── Helpers ───────────────────────────────────────────────────
function makeTag(overrides: Partial<TagRow> = {}): TagRow {
  return {
    id: "tag-1",
    label: "High Priority",
    description: "Important accounts",
    providerIds: [
      {
        sequencerId: "seq-1",
        providerName: "Instantly",
        providerTagId: "pt-1",
      },
    ],
    createdAt: "2026-01-15T00:00:00.000Z",
    ...overrides,
  };
}

function makeSequencer(overrides: Partial<SequencerOption> = {}): SequencerOption {
  return {
    id: "seq-1",
    name: "My Instantly",
    type: "Instantly",
    ...overrides,
  };
}

// ══════════════════════════════════════════════════════════════
// TagTable
// ══════════════════════════════════════════════════════════════
describe("TagTable", () => {
  const onEdit = jest.fn<any>();
  const onDelete = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders table headers", () => {
    render(<TagTable tags={[]} onEdit={onEdit} onDelete={onDelete} />);
    expect(screen.getByText("Label")).toBeDefined();
    expect(screen.getByText("Description")).toBeDefined();
    expect(screen.getByText("Providers")).toBeDefined();
    expect(screen.getByText("Created")).toBeDefined();
  });

  it("renders tag rows with label and description", () => {
    const tag = makeTag();
    render(<TagTable tags={[tag]} onEdit={onEdit} onDelete={onDelete} />);
    expect(screen.getByText("High Priority")).toBeDefined();
    expect(screen.getByText("Important accounts")).toBeDefined();
  });

  it("shows '—' for empty description", () => {
    const tag = makeTag({ description: null });
    render(<TagTable tags={[tag]} onEdit={onEdit} onDelete={onDelete} />);
    expect(screen.getByText("—")).toBeDefined();
  });

  it("shows 'None' when tag has no providers", () => {
    const tag = makeTag({ providerIds: [] });
    render(<TagTable tags={[tag]} onEdit={onEdit} onDelete={onDelete} />);
    expect(screen.getByText("None")).toBeDefined();
  });

  it("shows provider badges when providers exist", () => {
    const tag = makeTag();
    render(<TagTable tags={[tag]} onEdit={onEdit} onDelete={onDelete} />);
    expect(screen.getByText("Instantly")).toBeDefined();
    expect(screen.getByTestId("badge")).toBeDefined();
  });

  it("calls onEdit when Edit is clicked", () => {
    const tag = makeTag();
    render(<TagTable tags={[tag]} onEdit={onEdit} onDelete={onDelete} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(onEdit).toHaveBeenCalledWith(tag);
  });

  it("calls onDelete when Delete is clicked", () => {
    const tag = makeTag();
    render(<TagTable tags={[tag]} onEdit={onEdit} onDelete={onDelete} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(onDelete).toHaveBeenCalledWith(tag);
  });
});

// ══════════════════════════════════════════════════════════════
// TagListClient
// ══════════════════════════════════════════════════════════════
describe("TagListClient", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("shows EmptyState when there are no tags", () => {
    render(<TagListClient tags={[]} sequencers={[]} />);
    expect(screen.getByTestId("empty-state")).toBeDefined();
    expect(screen.getByText("No tags yet")).toBeDefined();
  });

  it("shows Card with tag count when tags exist", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    expect(screen.getByTestId("card")).toBeDefined();
    expect(screen.getByText(/1 total/)).toBeDefined();
  });

  it('shows "Create Tag" button', () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    const buttons = screen.getAllByText("Create Tag");
    const btn = buttons.find((el) => el.tagName === "BUTTON");
    expect(btn).toBeDefined();
  });

  it("renders TagTable with tags", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    expect(screen.getByText("High Priority")).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════
// CreateTagForm
// ══════════════════════════════════════════════════════════════
describe("CreateTagForm", () => {
  const onSuccess = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    mockFormAction = jest.fn<any>();
    (React.useActionState as jest.Mock<any>).mockReturnValue([
      mockFormState,
      mockFormAction,
    ]);
  });

  it("renders label input", () => {
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(screen.getByText("Label")).toBeDefined();
    expect(
      screen.getByPlaceholderText("e.g. High Priority"),
    ).toBeDefined();
  });

  it("renders description textarea", () => {
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(screen.getByText("Description")).toBeDefined();
    expect(
      screen.getByPlaceholderText("Optional description for this tag"),
    ).toBeDefined();
  });

  it("shows provider checkboxes when sequencers provided", () => {
    const seq = makeSequencer();
    render(<CreateTagForm sequencers={[seq]} onSuccess={onSuccess} />);
    expect(screen.getByText("Providers")).toBeDefined();
    expect(screen.getByText(/My Instantly/)).toBeDefined();
    expect(screen.getByRole("checkbox")).toBeDefined();
  });

  it('shows "No active providers found" when no sequencers', () => {
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(screen.getByText("No active providers found.")).toBeDefined();
  });

  it("renders Create Tag submit button", () => {
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(screen.getByText("Create Tag")).toBeDefined();
    expect(
      (screen.getByText("Create Tag") as HTMLButtonElement).type,
    ).toBe("submit");
  });
});

// ══════════════════════════════════════════════════════════════
// EditTagForm
// ══════════════════════════════════════════════════════════════
describe("EditTagForm", () => {
  const onSuccess = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    mockFormAction = jest.fn<any>();
    (React.useActionState as jest.Mock<any>).mockReturnValue([
      mockFormState,
      mockFormAction,
    ]);
  });

  it("renders label input with defaultValue", () => {
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    const input = screen.getByDisplayValue("High Priority");
    expect(input).toBeDefined();
  });

  it("renders description textarea with defaultValue", () => {
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    const textarea = screen.getByDisplayValue("Important accounts");
    expect(textarea).toBeDefined();
  });

  it("shows synced provider badges", () => {
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    expect(screen.getByText("Synced Providers")).toBeDefined();
    expect(screen.getByText("Instantly")).toBeDefined();
    expect(screen.getByTestId("badge")).toBeDefined();
  });

  it('shows "Not synced to any provider" when no providers', () => {
    const tag = makeTag({ providerIds: [] });
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    expect(
      screen.getByText("Not synced to any provider"),
    ).toBeDefined();
  });

  it("renders Save Changes submit button", () => {
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    const btn = screen.getByText("Save Changes");
    expect(btn).toBeDefined();
    expect((btn as HTMLButtonElement).type).toBe("submit");
  });
});
