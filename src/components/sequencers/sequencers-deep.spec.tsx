import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";
import type { WarmupStrategyRow, CustomerOption } from "@/types";

// ─── React useActionState mock ──────────────────────────────────────────────

let mockFormState: any = { success: false };
const mockFormAction = jest.fn<any>();
jest.mock("react", () => {
  const actual = jest.requireActual("react") as typeof React;
  return {
    ...actual,
    useActionState: jest.fn<any>(() => [mockFormState, mockFormAction]),
  };
});

// ─── Global mocks ───────────────────────────────────────────────────────────

jest.mock("next/navigation", () => ({
  useRouter: () => ({ refresh: jest.fn<any>(), push: jest.fn<any>() }),
}));

jest.mock("sonner", () => ({
  toast: { success: jest.fn<any>(), error: jest.fn<any>() },
}));

// UI mocks
jest.mock("@/components/ui/input", () => ({
  Input: (props: any) => <input {...props} />,
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/switch", () => ({
  Switch: ({ checked, onCheckedChange, id, defaultChecked, ...props }: any) => (
    <input
      type="checkbox"
      role="switch"
      id={id}
      checked={checked ?? defaultChecked ?? false}
      onChange={() => onCheckedChange?.(!checked)}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/slider", () => ({
  Slider: ({ value, defaultValue, onValueChange, ...props }: any) => (
    <input
      type="range"
      data-testid="slider"
      value={value?.[0] ?? defaultValue?.[0] ?? 50}
      onChange={(e: any) => onValueChange?.([Number(e.target.value)])}
      {...props}
    />
  ),
}));
jest.mock("@/components/ui/separator", () => ({
  Separator: () => <hr />,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, name }: any) => <div data-testid={`select-${name ?? "default"}`}>{children}</div>,
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));
jest.mock("@/components/ui/table", () => ({
  Table: ({ children }: any) => <table>{children}</table>,
  TableBody: ({ children }: any) => <tbody>{children}</tbody>,
  TableCell: ({ children }: any) => <td>{children}</td>,
  TableHead: ({ children }: any) => <th>{children}</th>,
  TableHeader: ({ children }: any) => <thead>{children}</thead>,
  TableRow: ({ children }: any) => <tr>{children}</tr>,
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children }: any) => <span data-testid="badge">{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} {...props}>{children}</button>
  ),
}));
jest.mock("@/components/ui/dropdown-menu", () => ({
  DropdownMenu: ({ children }: any) => <div>{children}</div>,
  DropdownMenuContent: ({ children }: any) => <div>{children}</div>,
  DropdownMenuItem: ({ children, onClick }: any) => <button onClick={onClick}>{children}</button>,
  DropdownMenuSeparator: () => <hr />,
  DropdownMenuTrigger: ({ children }: any) => <div>{children}</div>,
}));

// Icons
jest.mock("@tabler/icons-react", () =>
  new Proxy(
    {},
    {
      get: (_, name) => {
        const Component = (props: any) => <svg data-testid={String(name)} {...props} />;
        Component.displayName = String(name);
        return Component;
      },
    },
  ),
);

// Shared components
jest.mock("@/components/shared", () => ({
  SubmitButton: ({ children }: any) => <button type="submit">{children}</button>,
  FormErrorBanner: ({ state }: any) =>
    state?.error ? <div data-testid="error-banner">{state.error}</div> : null,
  FieldError: ({ errors }: any) => (errors?.length ? <span>{errors[0]}</span> : null),
  TagMultiSelect: ({ options, value, onChange, placeholder }: any) => (
    <div data-testid="tag-multi-select" data-count={value.length}>
      <span>{placeholder}</span>
      {options.map((o: any) => (
        <button key={o.id} onClick={() => onChange([...value, o.id])} data-tag={o.id}>
          {o.label}
        </button>
      ))}
    </div>
  ),
}));

jest.mock("@/hooks/use-server-action", () => ({
  useServerAction: () => ({ execute: jest.fn<any>(), isPending: false }),
}));

jest.mock("@/actions/warmup-strategy.actions", () => ({
  createWarmupStrategyAction: jest.fn<any>(),
  updateWarmupStrategyAction: jest.fn<any>(),
  deleteWarmupStrategyAction: jest.fn<any>(),
}));

// ─── Imports ────────────────────────────────────────────────────────────────

import { EditWarmupStrategyForm } from "./edit-warmup-strategy-form";
import { CreateWarmupStrategyForm } from "./create-warmup-strategy-form";
import { WarmupStrategyTable } from "./warmup-strategy-table";

// ─── Fixtures ───────────────────────────────────────────────────────────────

const customers: CustomerOption[] = [
  { id: "cust-1", name: "Acme Corp" },
  { id: "cust-2", name: "Globex Inc" },
];

const tagOptions = [
  { id: "tag-1", label: "Newsletter" },
  { id: "tag-2", label: "Outreach" },
];

const makeStrategy = (overrides: Partial<WarmupStrategyRow> = {}): WarmupStrategyRow => ({
  id: "ws-1",
  name: "Default Strategy",
  isDefault: true,
  customerId: null,
  dailyWarmupLimit: 40,
  incrementPerDay: 2,
  disableSlowRamp: false,
  weekdaysOnly: false,
  readEmulation: true,
  warmCustomTrackingDomain: false,
  openRate: 50,
  replyRate: 10,
  spamProtection: 80,
  markImportant: 50,
  tags: [],
  createdAt: "2026-01-01T00:00:00.000Z",
  customer: null,
  ...overrides,
});

// ═════════════════════════════════════════════════════════════════════════════
// EditWarmupStrategyForm
// ═════════════════════════════════════════════════════════════════════════════

describe("EditWarmupStrategyForm", () => {
  const baseProps = {
    strategy: makeStrategy(),
    customers,
    tagOptions,
    onSuccess: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
  });

  it("renders 'Strategy Name' label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Strategy Name")).toBeDefined();
  });

  it("pre-fills the strategy name input", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    const input = screen.getByDisplayValue("Default Strategy");
    expect(input).toBeDefined();
  });

  it("renders hidden input with strategy id", () => {
    const { container } = render(<EditWarmupStrategyForm {...baseProps} />);
    const hidden = container.querySelector('input[name="id"]') as HTMLInputElement;
    expect(hidden.value).toBe("ws-1");
  });

  it("renders 'Set as default strategy' switch label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Set as default strategy")).toBeDefined();
  });

  it("renders 'Scope' label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Scope")).toBeDefined();
  });

  it("renders customer options in scope select", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
    expect(screen.getByText("Globex Inc")).toBeDefined();
  });

  it("renders 'Warmup Settings' section", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Warmup Settings")).toBeDefined();
  });

  it("renders 'Daily Warmup Limit' label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Daily Warmup Limit")).toBeDefined();
  });

  it("renders 'Increase Per Day' label", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Increase Per Day")).toBeDefined();
  });

  it("renders 'Advanced Settings' section", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Advanced Settings")).toBeDefined();
  });

  it("renders slider labels: Reply Rate, Open Rate, Spam Protection, Mark Important", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Reply Rate")).toBeDefined();
    expect(screen.getByText("Open Rate")).toBeDefined();
    expect(screen.getByText("Spam Protection")).toBeDefined();
    expect(screen.getByText("Mark Important")).toBeDefined();
  });

  it("shows percentage values for sliders from strategy", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("10%")).toBeDefined(); // replyRate
    expect(screen.getAllByText("50%").length).toBe(2); // openRate + markImportant
    expect(screen.getByText("80%")).toBeDefined(); // spamProtection
  });

  it("renders 'Warmup Tags' section", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Warmup Tags")).toBeDefined();
  });

  it("renders 'Save Changes' submit button", () => {
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Save Changes")).toBeDefined();
  });

  it("shows error banner when form state has error", () => {
    mockFormState = { success: false, error: "Something went wrong" };
    render(<EditWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Something went wrong")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// CreateWarmupStrategyForm
// ═════════════════════════════════════════════════════════════════════════════

describe("CreateWarmupStrategyForm", () => {
  const baseProps = {
    customers,
    tagOptions,
    onSuccess: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockFormState = { success: false };
  });

  it("renders 'Strategy Name' label", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Strategy Name")).toBeDefined();
  });

  it("renders name input with placeholder", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByPlaceholderText("e.g. Standard 28-Day Warmup")).toBeDefined();
  });

  it("renders 'Set as default strategy' switch", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Set as default strategy")).toBeDefined();
  });

  it("renders Scope select with customers", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("renders 'Warmup Settings' section", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Warmup Settings")).toBeDefined();
  });

  it("renders 'Advanced Settings' section", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Advanced Settings")).toBeDefined();
  });

  it("renders slider labels", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Reply Rate")).toBeDefined();
    expect(screen.getByText("Open Rate")).toBeDefined();
    expect(screen.getByText("Spam Protection")).toBeDefined();
    expect(screen.getByText("Mark Important")).toBeDefined();
  });

  it("renders 'Warmup Tags' section with tag-multi-select", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByTestId("tag-multi-select")).toBeDefined();
  });

  it("renders 'Create Strategy' submit button", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Create Strategy")).toBeDefined();
  });

  it("shows error banner when form state has error", () => {
    mockFormState = { success: false, error: "Server error" };
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("Server error")).toBeDefined();
  });

  it("shows hints text for increment per day", () => {
    render(<CreateWarmupStrategyForm {...baseProps} />);
    expect(screen.getByText("0 = disabled")).toBeDefined();
  });
});

// ═════════════════════════════════════════════════════════════════════════════
// WarmupStrategyTable
// ═════════════════════════════════════════════════════════════════════════════

describe("WarmupStrategyTable", () => {
  const baseProps = {
    strategies: [] as WarmupStrategyRow[],
    onEdit: jest.fn<any>(),
    onApplyToAll: jest.fn<any>(),
    onDelete: jest.fn<any>(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("renders table column headers", () => {
    render(<WarmupStrategyTable {...baseProps} />);
    expect(screen.getByText("Name")).toBeDefined();
    expect(screen.getByText("Scope")).toBeDefined();
    expect(screen.getByText("Warmup")).toBeDefined();
    expect(screen.getByText("Advanced")).toBeDefined();
  });

  it("renders strategy name", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Default Strategy")).toBeDefined();
  });

  it("shows 'Default' badge for default strategies", () => {
    const strategies = [makeStrategy({ isDefault: true })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Default")).toBeDefined();
  });

  it("does not show 'Default' badge for non-default strategies", () => {
    const strategies = [makeStrategy({ isDefault: false })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.queryByText("Default")).toBeNull();
  });

  it("shows 'Global' for strategies without customerId", () => {
    const strategies = [makeStrategy({ customerId: null })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Global")).toBeDefined();
  });

  it("shows customer name for customer-scoped strategies", () => {
    const strategies = [
      makeStrategy({
        customerId: "cust-1",
        customer: { id: "cust-1", name: "Acme Corp" },
      }),
    ];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Acme Corp")).toBeDefined();
  });

  it("shows daily warmup limit in warmup column", () => {
    const strategies = [makeStrategy({ dailyWarmupLimit: 40 })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("40/day")).toBeDefined();
  });

  it("shows increment per day info", () => {
    const strategies = [makeStrategy({ incrementPerDay: 2 })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Increment: +2/day")).toBeDefined();
  });

  it("shows 'Off' when incrementPerDay is 0", () => {
    const strategies = [makeStrategy({ incrementPerDay: 0 })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Increment: Off")).toBeDefined();
  });

  it("shows 'Slow ramp off' when disableSlowRamp is true", () => {
    const strategies = [makeStrategy({ disableSlowRamp: true })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Slow ramp off")).toBeDefined();
  });

  it("shows advanced badges (Reply, Open, Spam, Important)", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Reply 10%")).toBeDefined();
    expect(screen.getByText("Open 50%")).toBeDefined();
    expect(screen.getByText("Spam 80%")).toBeDefined();
    expect(screen.getByText("Important 50%")).toBeDefined();
  });

  it("shows tag badges when strategy has tags", () => {
    const strategies = [makeStrategy({ tags: [{ id: "t-1", label: "Newsletter" }] })];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    expect(screen.getByText("Newsletter")).toBeDefined();
  });

  it("calls onEdit when 'Edit' dropdown item is clicked", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    fireEvent.click(screen.getByText("Edit"));
    expect(baseProps.onEdit).toHaveBeenCalledWith(strategies[0]);
  });

  it("calls onApplyToAll when 'Apply to All' dropdown item is clicked", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    fireEvent.click(screen.getByText("Apply to All"));
    expect(baseProps.onApplyToAll).toHaveBeenCalledWith(strategies[0]);
  });

  it("calls onDelete when 'Delete' dropdown item is clicked", () => {
    const strategies = [makeStrategy()];
    render(<WarmupStrategyTable {...baseProps} strategies={strategies} />);
    fireEvent.click(screen.getByText("Delete"));
    expect(baseProps.onDelete).toHaveBeenCalledWith(strategies[0]);
  });
});
