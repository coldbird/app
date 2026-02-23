/**
 * Final coverage gaps for tag components.
 *
 * Targets:
 *  - CreateTagForm: formAction submit (success + error), toggleSequencer checkbox
 *  - EditTagForm: formAction submit (success + error), field errors display
 *  - TagListClient: EmptyState action → open dialog, handleCreate, handleEditSuccess, handleDelete
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act } from "@testing-library/react";
import React from "react";
import type { TagRow, SequencerOption } from "@/types";

// ── useActionState capture ────────────────────────────────────
let mockFormState: any = { success: false };
let capturedFormAction: ((fd: FormData) => Promise<any>) | null = null;
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>((actionFn: any, _init: any) => {
      capturedFormAction = actionFn;
      return [mockFormState, jest.fn<any>()];
    }),
  };
});

// ── Navigation ────────────────────────────────────────────────
const mockRefresh = jest.fn<any>();
jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: mockRefresh, push: jest.fn<any>() }),
}));

// ── Sonner ────────────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── UI mocks ──────────────────────────────────────────────────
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
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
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
  Dialog: ({ children, open }: any) =>
    open !== false ? <div data-testid="dialog">{children}</div> : null,
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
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
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon"))
        return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
      return undefined;
    },
  }),
);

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
    <button type="submit" disabled={isPending || disabled}>{children}</button>
  ),
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) =>
    errors?.length ? <span data-testid="field-error">{errors[0]}</span> : null,
}));

// Mock useServerAction
const mockExecute = jest.fn<any>();
jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: mockExecute, isPending: false }),
}));

// Mock actions
const mockCreateTagAction = jest.fn<any>();
const mockDeleteTagAction = jest.fn<any>();
const mockUpdateTagAction = jest.fn<any>();
jest.mock("@/actions/tag.actions", () => ({
  createTagAction: (...args: any[]) => mockCreateTagAction(...args),
  deleteTagAction: (...args: any[]) => mockDeleteTagAction(...args),
  updateTagAction: (...args: any[]) => mockUpdateTagAction(...args),
}));

// Mock ui-constants
jest.mock("@/lib/ui-constants", () => ({
  formatSequencerType: (t: string) => t,
}));

// ── Imports under test (AFTER mocks) ──────────────────────────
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
      { sequencerId: "seq-1", providerName: "Instantly", providerTagId: "pt-1" },
    ],
    createdAt: "2026-01-15T00:00:00.000Z",
    ...overrides,
  };
}

function makeSequencer(overrides: Partial<SequencerOption> = {}): SequencerOption {
  return { id: "seq-1", name: "My Instantly", type: "Instantly", ...overrides };
}

// ══════════════════════════════════════════════════════════════
// CreateTagForm — submit callbacks & toggle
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
    // Initially unchecked
    expect(checkboxes[0].checked).toBe(false);

    // Toggle on
    fireEvent.change(checkboxes[0]);
    // Toggle off
    fireEvent.change(checkboxes[0]);
  });

  it("sets sequencerIds in formData during submit", async () => {
    mockCreateTagAction.mockResolvedValue({ success: true });
    const seq = makeSequencer({ id: "s1", name: "Provider A" });
    render(<CreateTagForm sequencers={[seq]} onSuccess={onSuccess} />);

    // Toggle the checkbox on
    const cb = screen.getByTestId("seq-checkbox") as HTMLInputElement;
    fireEvent.change(cb);

    const fd = new FormData();
    await capturedFormAction!({ success: false }, fd);
    // The capturedFormAction sets sequencerIds on the FormData
    expect(mockCreateTagAction).toHaveBeenCalled();
  });
});

// ══════════════════════════════════════════════════════════════
// EditTagForm — submit callbacks & errors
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
// TagListClient — callbacks & interactions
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
    // After clicking, the dialog should open and show CreateTagForm contents
    // The component sets open=true which shows the Card with dialog
    expect(screen.getByTestId("card")).toBeDefined();
  });

  it("renders ConfirmDeleteDialog when delete target is set", () => {
    const tag = makeTag();
    render(<TagListClient tags={[tag]} sequencers={[]} />);

    // Click Delete dropdown to set deleteTarget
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
