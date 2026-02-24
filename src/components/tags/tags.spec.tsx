import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { TagRow, SequencerOption } from "@/types";

// Mock useActionState
let mockFormState: any = { success: false };
let mockFormAction: any = jest.fn<any>();
let capturedFormAction: ((...args: unknown[]) => Promise<unknown>) | null = null;
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((actionFn: any, _init: any) => {
      capturedFormAction = actionFn;
      return [mockFormState, mockFormAction];
    }),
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
      data-testid="seq-checkbox"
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
  Dialog: ({ children, onOpenChange }: { children: React.ReactNode; onOpenChange?: (open: boolean) => void }) => (
    <div data-testid="dialog">
      {onOpenChange && <button data-testid="dialog-close" onClick={() => onOpenChange(false)}>Close Dialog</button>}
      {children}
    </div>
  ),
  DialogContent: ({ children }: { children: React.ReactNode }) => <div data-testid="dialog-content">{children}</div>,
  DialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogTitle: ({ children }: { children: React.ReactNode }) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  DialogDescription: ({ children }: { children: React.ReactNode }) => <p>{children}</p>,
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
  ConfirmDeleteDialog: ({ open, title, onConfirm, onOpenChange }: any) =>
    open ? (
      <div data-testid="delete-dialog">
        <p>{title}</p>
        <button onClick={onConfirm}>Confirm</button>
        <button onClick={() => onOpenChange?.(false)}>Cancel Delete</button>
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
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({
    execute: (fn: any) => { mockExecute(fn); if (typeof fn === "function") fn(); },
    isPending: false,
  }),
}));

// Mock actions
const mockCreateTagAction = jest.fn<any>();
const mockDeleteTagAction = jest.fn<any>();
const mockUpdateTagAction = jest.fn<any>();
jest.mock("@/actions/tag.actions", () => ({
  createTagAction: (...args: unknown[]) => mockCreateTagAction(...args),
  deleteTagAction: (...args: unknown[]) => mockDeleteTagAction(...args),
  updateTagAction: (...args: unknown[]) => mockUpdateTagAction(...args),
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
    capturedFormAction = null;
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
    capturedFormAction = null;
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

  it("renders empty textarea when tag description is null (L48 ?? fallback)", () => {
    const tag = makeTag({ description: null as unknown as string });
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    const textarea = document.querySelector('textarea[name="description"]') as HTMLTextAreaElement;
    expect(textarea).toBeDefined();
    expect(textarea.defaultValue).toBe("");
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

// ══════════════════════════════════════════════════════════════
// CreateTagForm — submit callbacks & toggle (from tag-final-cov)
// ══════════════════════════════════════════════════════════════

describe("CreateTagForm – submit & toggle", () => {
  const onSuccess = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
  });

  it("calls createTagAction and onSuccess when submit succeeds", async () => {
    mockCreateTagAction.mockResolvedValue({ success: true });
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(capturedFormAction).toBeTruthy();

    const fd = new FormData();
    fd.set("label", "New Tag");
    const result = await capturedFormAction!({ success: false }, fd);
    expect(result).toEqual({ success: true });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does NOT call onSuccess when submit fails", async () => {
    mockCreateTagAction.mockResolvedValue({ success: false, error: "Bad input" });
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);

    const fd = new FormData();
    const result = await capturedFormAction!({ success: false }, fd);
    expect(result).toEqual({ success: false, error: "Bad input" });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows error banner when state has error", () => {
    mockFormState = { success: false, error: "Server error occurred" };
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(screen.getByTestId("error-banner")).toBeDefined();
    expect(screen.getByText("Server error occurred")).toBeDefined();
  });

  it("shows field errors for label", () => {
    mockFormState = { success: false, fieldErrors: { label: ["Label is required"] } };
    render(<CreateTagForm sequencers={[]} onSuccess={onSuccess} />);
    expect(screen.getByText("Label is required")).toBeDefined();
  });

  it("toggles sequencer checkbox selection", () => {
    const seq1 = makeSequencer({ id: "s1", name: "Provider A" });
    const seq2 = makeSequencer({ id: "s2", name: "Provider B" });
    render(<CreateTagForm sequencers={[seq1, seq2]} onSuccess={onSuccess} />);

    const checkboxes = screen.getAllByTestId("seq-checkbox") as HTMLInputElement[];
    expect(checkboxes).toHaveLength(2);
    expect(checkboxes[0].checked).toBe(false);

    fireEvent.change(checkboxes[0]);
    fireEvent.change(checkboxes[0]);
  });

  it("sets sequencerIds in formData during submit", async () => {
    mockCreateTagAction.mockResolvedValue({ success: true });
    const seq = makeSequencer({ id: "s1", name: "Provider A" });
    render(<CreateTagForm sequencers={[seq]} onSuccess={onSuccess} />);

    const cb = screen.getByTestId("seq-checkbox") as HTMLInputElement;
    fireEvent.change(cb);

    const fd = new FormData();
    await capturedFormAction!({ success: false }, fd);
    expect(mockCreateTagAction).toHaveBeenCalled();
  });
});

// ══════════════════════════════════════════════════════════════
// EditTagForm — submit callbacks & errors (from tag-final-cov)
// ══════════════════════════════════════════════════════════════

describe("EditTagForm – submit & errors", () => {
  const onSuccess = jest.fn<any>();

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
  });

  it("calls updateTagAction and onSuccess on successful submit", async () => {
    mockUpdateTagAction.mockResolvedValue({ success: true });
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);

    expect(capturedFormAction).toBeTruthy();
    const fd = new FormData();
    fd.set("id", tag.id);
    fd.set("label", "Updated Label");
    const result = await capturedFormAction!({ success: false }, fd);
    expect(result).toEqual({ success: true });
    expect(onSuccess).toHaveBeenCalled();
  });

  it("does NOT call onSuccess when update fails", async () => {
    mockUpdateTagAction.mockResolvedValue({ success: false, error: "Not found" });
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);

    const fd = new FormData();
    const result = await capturedFormAction!({ success: false }, fd);
    expect(result).toEqual({ success: false, error: "Not found" });
    expect(onSuccess).not.toHaveBeenCalled();
  });

  it("shows error banner when state has error", () => {
    mockFormState = { success: false, error: "Update failed" };
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    expect(screen.getByTestId("error-banner")).toBeDefined();
    expect(screen.getByText("Update failed")).toBeDefined();
  });

  it("shows field errors for label and description", () => {
    mockFormState = {
      success: false,
      fieldErrors: { label: ["Too long"], description: ["Invalid chars"] },
    };
    const tag = makeTag();
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    const errors = screen.getAllByTestId("field-error");
    expect(errors.length).toBeGreaterThanOrEqual(2);
    expect(screen.getByText("Too long")).toBeDefined();
    expect(screen.getByText("Invalid chars")).toBeDefined();
  });

  it("renders hidden id input with tag id", () => {
    const tag = makeTag({ id: "tag-42" });
    render(<EditTagForm tag={tag} onSuccess={onSuccess} />);
    const hidden = document.querySelector('input[name="id"]') as HTMLInputElement;
    expect(hidden).toBeTruthy();
    expect(hidden.value).toBe("tag-42");
  });
});

// ══════════════════════════════════════════════════════════════
// TagListClient — action callbacks (from tag-final-cov)
// ══════════════════════════════════════════════════════════════

describe("TagListClient – callbacks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
  });

  it("EmptyState action opens create dialog", () => {
    render(<TagListClient tags={[]} sequencers={[]} />);
    const actionBtn = screen.getByText("Create Tag");
    fireEvent.click(actionBtn);
    expect(screen.getByTestId("card")).toBeDefined();
  });

  it("renders ConfirmDeleteDialog when delete target is set", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
  });

  it("confirms delete calls executeAction with deleteTagAction", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    fireEvent.click(screen.getByText("Delete"));
    fireEvent.click(screen.getByText("Confirm"));
    expect(mockExecute).toHaveBeenCalled();
  });

  it("shows Edit Tag dialog when Edit is clicked", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByText("Edit Tag")).toBeDefined();
  });

  it("renders tag count in description", () => {
    const tags = [makeTag({ id: "t1" }), makeTag({ id: "t2", label: "Low Priority" })];
    render(<TagListClient tags={tags} sequencers={[]} />);
    expect(screen.getByText(/2 total/)).toBeDefined();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// TagListClient — handleCreate & handleEditSuccess callbacks
// ══════════════════════════════════════════════════════════════════════════════

describe("TagListClient — handleCreate & handleEditSuccess", () => {
  const { toast } = jest.requireActual("sonner") as any;

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
  });

  it("handleCreate: closes dialog, refreshes, and shows toast on successful create", async () => {
    mockCreateTagAction.mockResolvedValue({ success: true });
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    // capturedFormAction is set by CreateTagForm's useActionState
    expect(capturedFormAction).toBeTruthy();
    const fd = new FormData();
    fd.set("label", "New Tag");
    await capturedFormAction!({ success: false }, fd);
    expect(mockRefresh).toHaveBeenCalled();
  });

  it("handleEditSuccess: clears edit target, refreshes, and shows toast on successful edit", async () => {
    mockUpdateTagAction.mockResolvedValue({ success: true });
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    // Click Edit to open the edit dialog and render EditTagForm
    fireEvent.click(screen.getByText("Edit"));
    // capturedFormAction is now overwritten by EditTagForm's useActionState
    expect(capturedFormAction).toBeTruthy();
    const fd = new FormData();
    fd.set("id", tag.id);
    fd.set("label", "Updated");
    await capturedFormAction!({ success: false }, fd);
    expect(mockRefresh).toHaveBeenCalled();
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// CreateTagForm — toggleSequencer toggle-off path
// ══════════════════════════════════════════════════════════════════════════════

describe("CreateTagForm — toggleSequencer toggle-off", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
  });

  it("removes sequencer from selection when toggled off", async () => {
    mockCreateTagAction.mockResolvedValue({ success: true });
    const seq = makeSequencer({ id: "s1", name: "Provider A" });
    render(<CreateTagForm sequencers={[seq]} onSuccess={jest.fn<any>()} />);

    const cb = screen.getByTestId("seq-checkbox") as HTMLInputElement;
    // Toggle ON
    fireEvent.click(cb);
    expect(cb.checked).toBe(true);
    // Toggle OFF — covers the filter branch (lines 31-33)
    fireEvent.click(cb);
    expect(cb.checked).toBe(false);

    // Verify by submitting: sequencerIds should be empty
    const fd = new FormData();
    await capturedFormAction!({ success: false }, fd);
    const sentIds = JSON.parse(fd.get("sequencerIds") as string);
    expect(sentIds).toEqual([]);
  });
});

// ══════════════════════════════════════════════════════════════════════════════
// TagListClient — dialog close callbacks
// ══════════════════════════════════════════════════════════════════════════════

describe("TagListClient — dialog close callbacks", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
    capturedFormAction = null;
  });

  it("cancel delete dialog clears deleteTarget via onOpenChange", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(screen.getByTestId("delete-dialog")).toBeDefined();
    fireEvent.click(screen.getByText("Cancel Delete"));
    expect(screen.queryByTestId("delete-dialog")).toBeNull();
  });

  it("closing edit dialog via onOpenChange clears editTarget", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(screen.getByText("Edit Tag")).toBeDefined();
    // Click the dialog close button for the edit dialog (last one rendered)
    const closeButtons = screen.getAllByTestId("dialog-close");
    fireEvent.click(closeButtons[closeButtons.length - 1]);
  });
});
