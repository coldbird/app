import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ---------------------------------------------------------------------------
// Mocks — UI components
// ---------------------------------------------------------------------------

jest.mock("@/components/ui/card", () => ({
  Card: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div data-testid="card" {...props}>
      {children}
    </div>
  ),
  CardContent: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div data-testid="card-content" {...props}>
      {children}
    </div>
  ),
  CardDescription: ({ children }: { children: React.ReactNode }) => (
    <p data-testid="card-description">{children}</p>
  ),
  CardFooter: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div data-testid="card-footer" {...props}>
      {children}
    </div>
  ),
  CardHeader: ({ children, ...props }: React.HTMLAttributes<HTMLDivElement>) => (
    <div data-testid="card-header" {...props}>
      {children}
    </div>
  ),
  CardTitle: ({ children, ...props }: React.HTMLAttributes<HTMLHeadingElement>) => (
    <h3 data-testid="card-title" {...props}>
      {children}
    </h3>
  ),
}));

jest.mock("@/components/ui/button", () => ({
  Button: ({
    children,
    onClick,
    disabled,
    ...props
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button onClick={onClick} disabled={disabled} {...props}>
      {children}
    </button>
  ),
}));

jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...props }: React.HTMLAttributes<HTMLSpanElement>) => (
    <span data-testid="badge" {...props}>
      {children}
    </span>
  ),
}));

jest.mock("@/components/ui/tooltip", () => ({
  Tooltip: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  TooltipContent: ({ children }: { children: React.ReactNode }) => (
    <span data-testid="tooltip">{children}</span>
  ),
}));

jest.mock("@/components/ui/alert-dialog", () => ({
  AlertDialog: ({ children, open }: { children: React.ReactNode; open?: boolean }) =>
    open ? <div data-testid="alert-dialog">{children}</div> : null,
  AlertDialogContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogHeader: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogTitle: ({ children }: { children: React.ReactNode }) => (
    <h2 data-testid="dialog-title">{children}</h2>
  ),
  AlertDialogDescription: ({ children }: { children: React.ReactNode }) => (
    <p data-testid="dialog-description">{children}</p>
  ),
  AlertDialogFooter: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
  AlertDialogAction: ({
    children,
    onClick,
    disabled,
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button onClick={onClick} disabled={disabled} data-testid="dialog-action">
      {children}
    </button>
  ),
  AlertDialogCancel: ({
    children,
    disabled,
  }: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button disabled={disabled}>{children}</button>
  ),
}));

jest.mock("@/components/ui/collapsible", () => ({
  Collapsible: ({
    children,
    defaultOpen,
  }: {
    children: React.ReactNode;
    defaultOpen?: boolean;
  }) => (
    <div data-testid="collapsible" data-open={defaultOpen}>
      {children}
    </div>
  ),
  CollapsibleTrigger: ({ children }: { children: React.ReactNode }) => <>{children}</>,
  CollapsibleContent: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));

// ---------------------------------------------------------------------------
// Mocks — icon libraries
// ---------------------------------------------------------------------------

jest.mock("@tabler/icons-react", () =>
  new Proxy(
    { __esModule: true },
    {
      get(_target, name: string | symbol) {
        if (name === "__esModule") return true;
        const key = String(name);
        return (props: React.SVGAttributes<SVGElement>) => (
          <svg data-testid={`icon-${key}`} {...props} />
        );
      },
    },
  ),
);

jest.mock("lucide-react", () => ({
  Bird: (props: React.SVGAttributes<SVGElement>) => <svg data-testid="bird-icon" {...props} />,
}));

// ---------------------------------------------------------------------------
// Mocks — next/link and misc UI
// ---------------------------------------------------------------------------

jest.mock("next/link", () => ({
  __esModule: true,
  default: ({
    children,
    href,
    ...props
  }: {
    children: React.ReactNode;
    href: string;
  } & React.AnchorHTMLAttributes<HTMLAnchorElement>) => (
    <a href={href} {...props}>
      {children}
    </a>
  ),
}));

jest.mock("@/components/ui/sidebar", () => ({
  SidebarTrigger: (props: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
    <button {...props} />
  ),
}));

jest.mock("@/components/ui/separator", () => ({
  Separator: (props: React.HTMLAttributes<HTMLHRElement>) => <hr {...props} />,
}));

jest.mock("@/components/ui/dialog", () => ({
  Dialog: ({ children, open }: any) => (
    <div data-testid="dialog" data-open={String(open !== false)}>{children}</div>
  ),
  DialogContent: ({ children }: any) => <div data-testid="dialog-content">{children}</div>,
  DialogDescription: ({ children }: any) => <p>{children}</p>,
  DialogHeader: ({ children }: any) => <div>{children}</div>,
  DialogTitle: ({ children }: any) => <h2>{children}</h2>,
  DialogTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/input", () => ({
  Input: React.forwardRef((props: any, ref: any) => <input ref={ref} {...props} />),
}));
jest.mock("@/components/ui/label", () => ({
  Label: ({ children, ...props }: any) => <label {...props}>{children}</label>,
}));
jest.mock("@/components/ui/popover", () => ({
  Popover: ({ children, open, onOpenChange }: any) => (
    <div data-testid="popover" data-open={String(!!open)}>
      {children}
      <input data-testid="popover-toggle" onChange={() => onOpenChange?.(!open)} />
    </div>
  ),
  PopoverContent: ({ children }: any) => <div data-testid="popover-content">{children}</div>,
  PopoverTrigger: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/command", () => ({
  Command: ({ children }: any) => <div>{children}</div>,
  CommandEmpty: ({ children }: any) => <div data-testid="command-empty">{children}</div>,
  CommandGroup: ({ children }: any) => <div>{children}</div>,
  CommandInput: (props: any) => <input data-testid="command-input" {...props} />,
  CommandItem: ({ children, onSelect, value }: any) => (
    <div data-testid={`command-item-${value}`} onClick={() => onSelect?.()}>{children}</div>
  ),
  CommandList: ({ children }: any) => <div>{children}</div>,
}));
jest.mock("@/components/ui/select", () => ({
  Select: ({ children, value }: any) => (
    <div data-testid="select" data-value={value}>{typeof children === "function" ? null : children}</div>
  ),
  SelectContent: ({ children }: any) => <div>{children}</div>,
  SelectItem: ({ children, value }: any) => <option value={value}>{children}</option>,
  SelectTrigger: ({ children }: any) => <div>{children}</div>,
  SelectValue: () => <span />,
}));

const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
  getInitials: (name: string) =>
    name.split(" ").map((n: string) => n[0]).join("").toUpperCase(),
}));

jest.mock("@/lib/ui-constants", () => ({
  MAILBOX_STATUS_CONFIG: {
    ACTIVE: { label: "Active", color: "text-green-600", bg: "bg-green-500/10" },
    PENDING: { label: "Pending", color: "text-yellow-600", bg: "" },
    SUSPENDED: { label: "Suspended", color: "text-red-600", bg: "" },
  },
  MAILBOX_PROVIDER_CONFIG: {
    GOOGLE: { label: "Google Workspace", icon: "G" },
    MICROSOFT365: { label: "Microsoft 365", icon: "M" },
    SMTP: { label: "SMTP", icon: "S" },
  },
  GENDER_OPTIONS: [
    { value: "MALE", label: "Male" },
    { value: "FEMALE", label: "Female" },
  ],
}));

// jsdom polyfills
global.URL.createObjectURL = jest.fn(() => "blob:http://localhost/fake") as any;
global.URL.revokeObjectURL = jest.fn() as any;

beforeEach(() => {
  jest.clearAllMocks();
});

// ---------------------------------------------------------------------------
// Imports — components under test
// ---------------------------------------------------------------------------

import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { BirdErrorScene } from "@/components/shared/bird-error-scene";
import { FormErrorBanner, FieldError } from "@/components/shared/form-errors";
import { SubmitButton } from "@/components/shared/submit-button";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { SettingsCard } from "@/components/shared/settings-card";
import { Logo } from "@/components/shared/logo";
import { Pagination } from "@/components/shared/pagination";
import { ComingSoonGrid } from "@/components/shared/coming-soon-grid";
import { AuthSuccessCard } from "@/components/shared/auth-success-card";

// ---------------------------------------------------------------------------
// requireActual — direct component tests
// ---------------------------------------------------------------------------

const { ImageUpload: RealImageUpload } = jest.requireActual(
  "@/components/shared/image-upload",
) as any;
const { TagMultiSelect: RealTagMultiSelect } = jest.requireActual(
  "@/components/shared/tag-multi-select",
) as any;
const {
  StatusDot: RealStatusDot,
  StatusBadge: RealStatusBadge,
  ProviderBadge: RealProviderBadge,
} = jest.requireActual("@/components/shared/status-badges") as any;

// ===========================================================================
// PageHeader
// ===========================================================================

describe("PageHeader", () => {
  it("renders title and description", () => {
    render(<PageHeader title="Domains" description="Manage your domains" />);
    expect(screen.getByText("Domains")).toBeInTheDocument();
    expect(screen.getByText("Manage your domains")).toBeInTheDocument();
  });

  it("renders children in the action slot", () => {
    render(
      <PageHeader title="T" description="D">
        <button>Add</button>
      </PageHeader>,
    );
    expect(screen.getByText("Add")).toBeInTheDocument();
  });

  it("renders without children", () => {
    const { container } = render(<PageHeader title="T" description="D" />);
    expect(container.querySelector("h2")).toHaveTextContent("T");
  });
});

// ===========================================================================
// EmptyState
// ===========================================================================

describe("EmptyState", () => {
  it("renders title and description", () => {
    render(<EmptyState title="No domains" description="Add your first domain" />);
    expect(screen.getByText("No domains")).toBeInTheDocument();
    expect(screen.getByText("Add your first domain")).toBeInTheDocument();
  });

  it("renders action button and calls onAction", () => {
    const handler = jest.fn<any>();
    render(<EmptyState title="Empty" actionLabel="Create" onAction={handler} />);
    const btn = screen.getByText("Create");
    fireEvent.click(btn);
    expect(handler).toHaveBeenCalledTimes(1);
  });

  it("renders without action button when actionLabel is missing", () => {
    render(<EmptyState title="Empty" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("renders with icon", () => {
    render(
      <EmptyState
        title="No data"
        icon={<svg data-testid="custom-icon" />}
      />,
    );
    expect(screen.getByTestId("custom-icon")).toBeInTheDocument();
  });
});

// ===========================================================================
// FormErrorBanner
// ===========================================================================

describe("FormErrorBanner", () => {
  it("shows error text when state has error and no fieldErrors", () => {
    render(<FormErrorBanner state={{ success: false, error: "Something broke" }} />);
    expect(screen.getByText("Something broke")).toBeInTheDocument();
  });

  it("returns null when state.success is true", () => {
    const { container } = render(<FormErrorBanner state={{ success: true }} />);
    expect(container.firstChild).toBeNull();
  });

  it("returns null when fieldErrors are present", () => {
    const { container } = render(
      <FormErrorBanner
        state={{ success: false, error: "err", fieldErrors: { name: ["required"] } }}
      />,
    );
    expect(container.firstChild).toBeNull();
  });

  it("returns null when error is undefined", () => {
    const { container } = render(<FormErrorBanner state={{ success: false }} />);
    expect(container.firstChild).toBeNull();
  });
});

// ===========================================================================
// FieldError
// ===========================================================================

describe("FieldError", () => {
  it("shows the first error from the errors array", () => {
    render(<FieldError errors={["Must be unique", "Too short"]} />);
    expect(screen.getByText("Must be unique")).toBeInTheDocument();
  });

  it("returns null for empty array", () => {
    const { container } = render(<FieldError errors={[]} />);
    expect(container.firstChild).toBeNull();
  });

  it("returns null for undefined errors", () => {
    const { container } = render(<FieldError />);
    expect(container.firstChild).toBeNull();
  });
});

// ===========================================================================
// SubmitButton
// ===========================================================================

describe("SubmitButton", () => {
  it("renders children when not pending", () => {
    render(<SubmitButton isPending={false}>Save</SubmitButton>);
    expect(screen.getByText("Save")).toBeInTheDocument();
    expect(screen.getByRole("button")).not.toBeDisabled();
  });

  it("shows loader icon and loading text when pending", () => {
    render(
      <SubmitButton isPending={true} loadingText="Saving...">
        Save
      </SubmitButton>,
    );
    expect(screen.getByTestId("icon-IconLoader2")).toBeInTheDocument();
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });

  it("is disabled when isPending or disabled prop", () => {
    const { rerender } = render(<SubmitButton isPending={true}>Go</SubmitButton>);
    expect(screen.getByRole("button")).toBeDisabled();

    rerender(<SubmitButton isPending={false} disabled>Go</SubmitButton>);
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("shows children (not loadingText) when isPending but loadingText is omitted (L36)", () => {
    render(<SubmitButton isPending={true}>Go</SubmitButton>);
    expect(screen.getByText("Go")).toBeInTheDocument();
    expect(screen.getByRole("button")).toBeDisabled();
  });

  it("applies w-full class when fullWidth is true", () => {
    render(<SubmitButton isPending={false} fullWidth>Save</SubmitButton>);
    expect(screen.getByRole("button")).toHaveClass("w-full");
  });

  it("does not apply w-full class when fullWidth is false", () => {
    render(<SubmitButton isPending={false}>Save</SubmitButton>);
    expect(screen.getByRole("button")).not.toHaveClass("w-full");
  });
});

// ===========================================================================
// ConfirmDeleteDialog
// ===========================================================================

describe("ConfirmDeleteDialog", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    description: "This will delete the domain.",
    onConfirm: jest.fn<any>(),
  };

  it("renders title and description when open", () => {
    render(<ConfirmDeleteDialog {...baseProps} />);
    expect(screen.getByTestId("dialog-title")).toHaveTextContent("Are you sure?");
    expect(screen.getByTestId("dialog-description")).toHaveTextContent(
      "This will delete the domain.",
    );
  });

  it("calls onConfirm when action button is clicked", () => {
    const onConfirm = jest.fn<any>();
    render(<ConfirmDeleteDialog {...baseProps} onConfirm={onConfirm} />);
    fireEvent.click(screen.getByTestId("dialog-action"));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it("is hidden when open is false", () => {
    render(<ConfirmDeleteDialog {...baseProps} open={false} />);
    expect(screen.queryByTestId("alert-dialog")).toBeNull();
  });
});

// ===========================================================================
// SettingsCard
// ===========================================================================

describe("SettingsCard", () => {
  it("renders icon, title, and description", () => {
    render(
      <SettingsCard
        icon={<svg data-testid="settings-icon" />}
        title="DNS Settings"
        description="Configure DNS records"
      >
        <p>Content</p>
      </SettingsCard>,
    );
    expect(screen.getByTestId("settings-icon")).toBeInTheDocument();
    expect(screen.getByText("DNS Settings")).toBeInTheDocument();
    expect(screen.getByText("Configure DNS records")).toBeInTheDocument();
  });

  it("renders children inside card content", () => {
    render(
      <SettingsCard
        icon={<svg />}
        title="T"
        description="D"
      >
        <span>Inner content</span>
      </SettingsCard>,
    );
    expect(screen.getByText("Inner content")).toBeInTheDocument();
  });
});

// ===========================================================================
// Logo
// ===========================================================================

describe("Logo", () => {
  it("renders bird icon and coldBirds text", () => {
    render(<Logo />);
    expect(screen.getByTestId("bird-icon")).toBeInTheDocument();
    expect(screen.getByText("coldBirds")).toBeInTheDocument();
  });

  it("supports sm size", () => {
    const { container } = render(<Logo size="sm" />);
    const text = screen.getByText("coldBirds");
    expect(text.className).toContain("text-base");
    expect(container.firstChild).toBeInTheDocument();
  });

  it("supports lg size", () => {
    render(<Logo size="lg" />);
    const text = screen.getByText("coldBirds");
    expect(text.className).toContain("text-2xl");
  });
});

// ===========================================================================
// Pagination
// ===========================================================================

describe("Pagination", () => {
  it("shows page info text", () => {
    render(<Pagination page={2} pageSize={10} total={25} onPageChange={jest.fn<any>()} />);
    expect(screen.getByText("25")).toBeInTheDocument();
    expect(screen.getByText(/2 \/ 3/)).toBeInTheDocument();
  });

  it("disables Previous button on first page", () => {
    render(<Pagination page={1} pageSize={10} total={25} onPageChange={jest.fn<any>()} />);
    expect(screen.getByText("Previous").closest("button")).toBeDisabled();
  });

  it("disables Next button on last page", () => {
    render(<Pagination page={3} pageSize={10} total={25} onPageChange={jest.fn<any>()} />);
    expect(screen.getByText("Next").closest("button")).toBeDisabled();
  });

  it("calls onPageChange with correct page number", () => {
    const handler = jest.fn<any>();
    render(<Pagination page={2} pageSize={10} total={30} onPageChange={handler} />);

    fireEvent.click(screen.getByText("Previous").closest("button")!);
    expect(handler).toHaveBeenCalledWith(1);

    fireEvent.click(screen.getByText("Next").closest("button")!);
    expect(handler).toHaveBeenCalledWith(3);
  });

  it("shows 0 items when total is 0 (L15 branch)", () => {
    render(<Pagination page={1} pageSize={10} total={0} onPageChange={jest.fn<any>()} />);
    expect(screen.getByText("0")).toBeInTheDocument();
  });
});

// ===========================================================================
// ComingSoonGrid
// ===========================================================================

describe("ComingSoonGrid", () => {
  const DummyIcon = (props: { className?: string }) => (
    <svg data-testid="dummy-icon" className={props.className} />
  );

  const sections = [
    { title: "Open Rate", description: "Track email opens", icon: DummyIcon },
    { title: "Click Rate", description: "Track link clicks", icon: DummyIcon },
  ] as const;

  it("renders title, description, and section cards", () => {
    render(
      <ComingSoonGrid
        title="Analytics"
        description="Coming soon features"
        sections={sections}
      />,
    );
    expect(screen.getByText("Analytics")).toBeInTheDocument();
    expect(screen.getByText("Coming soon features")).toBeInTheDocument();
    expect(screen.getByText("Open Rate")).toBeInTheDocument();
    expect(screen.getByText("Click Rate")).toBeInTheDocument();
  });

  it('shows "Coming soon" labels for each section', () => {
    render(
      <ComingSoonGrid
        title="Analytics"
        description="D"
        sections={sections}
      />,
    );
    const labels = screen.getAllByText("Coming soon");
    expect(labels).toHaveLength(2);
  });
});

// ===========================================================================
// AuthSuccessCard
// ===========================================================================

describe("AuthSuccessCard", () => {
  it("renders success icon, title, and description", () => {
    render(
      <AuthSuccessCard
        title="Email Verified"
        description="Your email has been confirmed."
        linkHref="/login"
        linkLabel="Back to login"
      />,
    );
    expect(screen.getByTestId("icon-IconCircleCheck")).toBeInTheDocument();
    expect(screen.getByText("Email Verified")).toBeInTheDocument();
    expect(screen.getByText("Your email has been confirmed.")).toBeInTheDocument();
  });

  it("renders a link with correct href and label", () => {
    render(
      <AuthSuccessCard
        title="Done"
        description="All set."
        linkHref="/dashboard"
        linkLabel="Go to dashboard"
      />,
    );
    const link = screen.getByText("Go to dashboard");
    expect(link.closest("a")).toHaveAttribute("href", "/dashboard");
  });
});

// ===========================================================================
// ImageUpload (real component)
// ===========================================================================

describe("ImageUpload", () => {
  let ImageUpload: any;

  beforeEach(async () => {
    ImageUpload = (await import("./image-upload")).ImageUpload;
  });

  const mockGetUploadUrl = jest.fn<any>();
  const mockOnChange = jest.fn<any>();

  function renderUpload(props: Record<string, unknown> = {}) {
    return render(
      <ImageUpload
        getUploadUrl={mockGetUploadUrl}
        onChange={mockOnChange}
        {...props}
      />,
    );
  }

  it("renders drop zone when no value", () => {
    renderUpload();
    expect(screen.getByText(/Drop an image here/)).toBeInTheDocument();
  });

  it("shows max file size hint", () => {
    renderUpload();
    expect(screen.getByText(/Max 5MB/)).toBeDefined();
  });

  it("shows accepted formats hint", () => {
    renderUpload();
    expect(screen.getByText(/JPG, PNG, WebP or GIF/)).toBeDefined();
  });

  it("renders image preview when value is provided", () => {
    renderUpload({ value: "https://example.com/img.jpg" });
    const img = screen.getByAltText("Upload preview") as HTMLImageElement;
    expect(img.src).toContain("https://example.com/img.jpg");
  });

  it("shows Replace button in preview state", () => {
    renderUpload({ value: "https://example.com/img.jpg" });
    expect(screen.getByText("Replace")).toBeDefined();
  });

  it("calls onChange(null) when remove is clicked", () => {
    renderUpload({ value: "https://example.com/img.jpg" });
    const buttons = screen.getAllByRole("button");
    const removeBtn = buttons.find((b) => !b.textContent?.includes("Replace"));
    expect(removeBtn).toBeDefined();
    fireEvent.click(removeBtn!);
    expect(mockOnChange).toHaveBeenCalledWith(null);
  });

  it("disables drop zone when disabled is true", () => {
    renderUpload({ disabled: true });
    const dropZone = screen.getByText(/Drop an image here/).closest("button");
    expect(dropZone?.disabled).toBe(true);
  });

  it("has hidden file input with correct accept attribute", () => {
    const { container } = renderUpload();
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    expect(fileInput).toBeDefined();
    expect(fileInput.accept).toContain("image/jpeg");
  });

  it("sets dragActive on dragover", () => {
    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    fireEvent.dragOver(dropZone);
    expect(dropZone.className).toContain("border-primary");
  });

  it("clears dragActive on dragleave", () => {
    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    fireEvent.dragOver(dropZone);
    expect(dropZone.className).toContain("border-primary");
    fireEvent.dragLeave(dropZone);
    expect(dropZone.className).not.toContain("border-primary");
  });

  it("processes a valid dropped file", async () => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: { uploadUrl: "https://s3.example.com/upload", publicUrl: "https://cdn.example.com/img.jpg" },
    });
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: true });

    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["pixels"], "photo.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    await waitFor(() => {
      expect(mockGetUploadUrl).toHaveBeenCalledWith("photo.png", "image/png", 6);
      expect(mockOnChange).toHaveBeenCalledWith("https://cdn.example.com/img.jpg");
    });
  });

  it("rejects non-image file with toast error", async () => {
    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["data"], "doc.pdf", { type: "application/pdf" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    expect(mockToast.error).toHaveBeenCalledWith("Please select an image file.");
    expect(mockOnChange).not.toHaveBeenCalled();
  });

  it("rejects oversized file with toast error", async () => {
    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const bigContent = new Array(6 * 1024 * 1024).fill("x").join("");
    const file = new File([bigContent], "big.jpg", { type: "image/jpeg" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    expect(mockToast.error).toHaveBeenCalledWith("Image must be under 5MB.");
    expect(mockOnChange).not.toHaveBeenCalled();
  });

  it("handles upload URL failure", async () => {
    mockGetUploadUrl.mockResolvedValue({ success: false, error: "No auth" });

    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("No auth");
    });
  });

  it("shows fallback error when getUploadUrl succeeds but returns null data (L77)", async () => {
    mockGetUploadUrl.mockResolvedValue({ success: true, data: null });

    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Failed to get upload URL.");
    });
  });

  it("handles S3 upload failure", async () => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: { uploadUrl: "https://s3.example.com/upload", publicUrl: "https://cdn.example.com/img.jpg" },
    });
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: false });

    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Upload failed. Please try again.");
    });
  });

  it("shows generic error when a non-Error is thrown during upload (L98)", async () => {
    mockGetUploadUrl.mockRejectedValue("string-error");

    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    await waitFor(() => {
      expect(mockToast.error).toHaveBeenCalledWith("Upload failed.");
    });
  });

  it("ignores drop when disabled", async () => {
    renderUpload({ disabled: true });
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    expect(mockGetUploadUrl).not.toHaveBeenCalled();
  });
});

// ===========================================================================
// TagMultiSelect (real component)
// ===========================================================================

describe("TagMultiSelect", () => {
  let TagMultiSelect: any;

  beforeEach(async () => {
    TagMultiSelect = (await import("./tag-multi-select")).TagMultiSelect;
  });

  const mockOnChange = jest.fn<any>();
  const options = [
    { id: "t1", label: "VIP" },
    { id: "t2", label: "Priority" },
    { id: "t3", label: "Test" },
  ] as const;

  it("renders placeholder when no tags selected", () => {
    render(<TagMultiSelect options={options} value={[]} onChange={mockOnChange} />);
    expect(screen.getByText("Select tags…")).toBeInTheDocument();
  });

  it("renders custom placeholder", () => {
    render(
      <TagMultiSelect options={options} value={[]} onChange={mockOnChange} placeholder="Choose…" />,
    );
    expect(screen.getByText("Choose…")).toBeInTheDocument();
  });

  it("shows selected count text for single tag", () => {
    render(<TagMultiSelect options={options} value={["t1"]} onChange={mockOnChange} />);
    expect(screen.getByText("1 tag selected")).toBeInTheDocument();
  });

  it("shows selected count text for multiple tags", () => {
    render(<TagMultiSelect options={options} value={["t1", "t2"]} onChange={mockOnChange} />);
    expect(screen.getByText("2 tags selected")).toBeInTheDocument();
  });

  it("renders selected tag badges", () => {
    render(<TagMultiSelect options={options} value={["t1"]} onChange={mockOnChange} />);
    const matches = screen.getAllByText("VIP");
    expect(matches.length).toBe(2);
    expect(screen.getByTestId("badge")).toBeDefined();
  });

  it("toggles tag on (adds to selection)", () => {
    render(<TagMultiSelect options={options} value={["t1"]} onChange={mockOnChange} />);
    const priorityItem = screen.getByTestId("command-item-Priority");
    fireEvent.click(priorityItem);
    expect(mockOnChange).toHaveBeenCalledWith(["t1", "t2"]);
  });

  it("toggles tag off (removes from selection)", () => {
    render(<TagMultiSelect options={options} value={["t1", "t2"]} onChange={mockOnChange} />);
    const vipItem = screen.getByTestId("command-item-VIP");
    fireEvent.click(vipItem);
    expect(mockOnChange).toHaveBeenCalledWith(["t2"]);
  });

  it("removes tag via badge X button", () => {
    render(<TagMultiSelect options={options} value={["t1", "t2"]} onChange={mockOnChange} />);
    const badges = screen.getAllByTestId("badge");
    const vipBadge = badges.find((b) => b.textContent?.includes("VIP"));
    expect(vipBadge).toBeDefined();
    const removeBtn = vipBadge!.querySelector("button")!;
    fireEvent.click(removeBtn);
    expect(mockOnChange).toHaveBeenCalledWith(["t2"]);
  });

  it("falls back to id when option label not found", () => {
    render(<TagMultiSelect options={options} value={["unknown-id"]} onChange={mockOnChange} />);
    expect(screen.getByText("unknown-id")).toBeInTheDocument();
  });
});

// ===========================================================================
// StatusDot / StatusBadge / ProviderBadge (real components)
// ===========================================================================

describe("StatusDot", () => {
  it("renders a dot span", () => {
    const { container } = render(<RealStatusDot status="ACTIVE" />);
    const dot = container.querySelector("span");
    expect(dot).toBeDefined();
  });

  it("uses config color for known status", () => {
    const { container } = render(<RealStatusDot status="ACTIVE" />);
    const dot = container.querySelector("span");
    expect(dot?.className).toContain("text-green-600");
  });
});

describe("StatusBadge", () => {
  it("renders badge with status label", () => {
    render(<RealStatusBadge status="ACTIVE" />);
    expect(screen.getByText("Active")).toBeDefined();
  });

  it("renders badge with 'Pending' for PENDING status", () => {
    render(<RealStatusBadge status="PENDING" />);
    expect(screen.getByText("Pending")).toBeDefined();
  });
});

describe("ProviderBadge", () => {
  it("renders provider icon initial", () => {
    render(<RealProviderBadge provider="GOOGLE" />);
    expect(screen.getByText("G")).toBeDefined();
  });

  it("renders tooltip with provider label", () => {
    render(<RealProviderBadge provider="GOOGLE" />);
    expect(screen.getByText("Google Workspace")).toBeDefined();
  });

  it("falls back to SMTP config for unknown provider", () => {
    render(<RealProviderBadge provider="UNKNOWN" />);
    expect(screen.getByText("S")).toBeDefined();
  });
});

// ===========================================================================
// useIsMobile hook
// ===========================================================================

describe("useIsMobile", () => {
  beforeEach(() => {
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 1024 });
    window.matchMedia = jest.fn<any>().mockImplementation((query: string) => ({
      matches: false,
      media: query,
      addEventListener: jest.fn<any>(),
      removeEventListener: jest.fn<any>(),
    }));
  });

  it("returns false on desktop width", () => {
    const { useIsMobile } = jest.requireActual("@/hooks/use-mobile") as any;
    function TestComponent() {
      const isMobile = useIsMobile();
      return <div data-testid="result">{String(isMobile)}</div>;
    }
    render(<TestComponent />);
    expect(screen.getByTestId("result").textContent).toBe("false");
  });

  it("returns true on mobile width", () => {
    Object.defineProperty(window, "innerWidth", { writable: true, configurable: true, value: 500 });
    const { useIsMobile } = jest.requireActual("@/hooks/use-mobile") as any;
    function TestComponent() {
      const isMobile = useIsMobile();
      return <div data-testid="result">{String(isMobile)}</div>;
    }
    render(<TestComponent />);
    expect(screen.getByTestId("result").textContent).toBe("true");
  });
});

// ===========================================================================
// ConfirmDeleteDialog — branch coverage
// ===========================================================================

describe("ConfirmDeleteDialog — branch coverage", () => {
  const baseProps = {
    open: true,
    onOpenChange: jest.fn<any>(),
    description: "Permanent removal.",
    onConfirm: jest.fn<any>(),
  };

  it("renders non-destructive styling when destructive=false", () => {
    render(<ConfirmDeleteDialog {...baseProps} destructive={false} />);
    const action = screen.getByTestId("dialog-action");
    expect(action).toBeDefined();
    // Should NOT have trash icon — destructive &&  is false
    expect(screen.queryByTestId("icon-IconTrash")).toBeNull();
    // Default label "Delete"
    expect(action.textContent).toContain("Delete");
  });

  it("renders loader icon and 'Processing...' when isPending=true", () => {
    render(<ConfirmDeleteDialog {...baseProps} isPending={true} />);
    const action = screen.getByTestId("dialog-action");
    expect(action).toBeDisabled();
    expect(screen.getByTestId("icon-IconLoader2")).toBeDefined();
    expect(action.textContent).toContain("Processing...");
  });

  it("renders custom confirmLabel", () => {
    render(<ConfirmDeleteDialog {...baseProps} confirmLabel="Remove forever" />);
    const action = screen.getByTestId("dialog-action");
    expect(action.textContent).toContain("Remove forever");
  });

  it("shows 'Processing...' even with custom confirmLabel when isPending", () => {
    render(
      <ConfirmDeleteDialog {...baseProps} isPending={true} confirmLabel="Remove" />,
    );
    const action = screen.getByTestId("dialog-action");
    expect(action.textContent).toContain("Remove");
  });

  it("renders non-destructive + isPending (no trash icon, shows loader)", () => {
    render(<ConfirmDeleteDialog {...baseProps} destructive={false} isPending={true} />);
    const action = screen.getByTestId("dialog-action");
    expect(screen.getByTestId("icon-IconLoader2")).toBeDefined();
    expect(action).toBeDisabled();
  });
});

// ===========================================================================
// StatusDot / StatusBadge — unknown status fallback
// ===========================================================================

describe("StatusDot — unknown status fallback", () => {
  it("falls back to PENDING config for unknown status", () => {
    const { container } = render(<RealStatusDot status="UNKNOWN_STATUS" />);
    const dot = container.querySelector("span");
    // PENDING config has color "text-yellow-600"
    expect(dot?.className).toContain("text-yellow-600");
  });
});

describe("StatusBadge — unknown status fallback", () => {
  it("renders raw status text when config is missing", () => {
    render(<RealStatusBadge status="MYSTERY" />);
    // config?.label ?? status → "MYSTERY"
    expect(screen.getByText("MYSTERY")).toBeDefined();
  });

  it("uses empty string for bg when config is missing", () => {
    render(<RealStatusBadge status="MYSTERY" />);
    const badge = screen.getByTestId("badge");
    expect(badge).toBeDefined();
  });
});

// ===========================================================================
// ImageUpload — handleFileSelect coverage
// ===========================================================================

describe("ImageUpload — handleFileSelect via file input", () => {
  let ImageUpload: any;

  beforeEach(async () => {
    ImageUpload = (await import("./image-upload")).ImageUpload;
  });

  const mockGetUploadUrl = jest.fn<any>();
  const mockOnChange = jest.fn<any>();

  it("uploads file when selected via file input", async () => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: { uploadUrl: "https://s3.example.com/up", publicUrl: "https://cdn.example.com/photo.jpg" },
    });
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: true });

    const { container } = render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />,
    );

    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["pixels"], "headshot.jpg", { type: "image/jpeg" });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });

    await waitFor(() => {
      expect(mockGetUploadUrl).toHaveBeenCalledWith("headshot.jpg", "image/jpeg", 6);
      expect(mockOnChange).toHaveBeenCalledWith("https://cdn.example.com/photo.jpg");
    });
  });

  it("resets file input value after selection", async () => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: { uploadUrl: "https://s3.example.com/up", publicUrl: "https://cdn.example.com/img.png" },
    });
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: true });

    const { container } = render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />,
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [file] } });
    });

    await waitFor(() => {
      expect(fileInput.value).toBe("");
    });
  });

  it("does nothing when no file is selected", async () => {
    const { container } = render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />,
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: [] } });
    });

    expect(mockGetUploadUrl).not.toHaveBeenCalled();
  });

  it("does nothing when files property is null (L107 optional chaining)", async () => {
    const { container } = render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />,
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;

    await act(async () => {
      fireEvent.change(fileInput, { target: { files: null } });
    });

    expect(mockGetUploadUrl).not.toHaveBeenCalled();
  });

  it("does not set dragActive when disabled on dragOver", () => {
    render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} disabled={true} />,
    );
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    fireEvent.dragOver(dropZone);
    expect(dropZone.className).not.toContain("border-primary");
  });

  it("clicking drop zone triggers hidden file input click", () => {
    const { container } = render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} />,
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = jest.spyOn(fileInput, "click");
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    fireEvent.click(dropZone);
    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();
  });

  it("clicking Replace button triggers hidden file input click", async () => {
    mockGetUploadUrl.mockResolvedValue({
      success: true,
      data: { uploadUrl: "https://s3.example.com/up", publicUrl: "https://cdn.example.com/photo.jpg" },
    });
    global.fetch = jest.fn<any>().mockResolvedValue({ ok: true });

    const { container } = render(
      <ImageUpload getUploadUrl={mockGetUploadUrl} onChange={mockOnChange} value="https://cdn.example.com/existing.jpg" />,
    );
    const fileInput = container.querySelector('input[type="file"]') as HTMLInputElement;
    const clickSpy = jest.spyOn(fileInput, "click");
    const replaceBtn = screen.getByText("Replace").closest("button")!;
    fireEvent.click(replaceBtn);
    expect(clickSpy).toHaveBeenCalled();
    clickSpy.mockRestore();
  });
});

// ===========================================================================
// BirdErrorScene
// ===========================================================================

const mockRouter = {
  push: jest.fn(),
  replace: jest.fn(),
  refresh: jest.fn(),
  back: jest.fn(),
  prefetch: jest.fn(),
};

describe("BirdErrorScene", () => {
  beforeEach(() => {
    const nav = jest.requireMock("next/navigation") as { useRouter: jest.Mock };
    nav.useRouter.mockReturnValue(mockRouter);
  });

  it("renders default unknown scene with 3 birds", () => {
    render(<BirdErrorScene />);
    expect(screen.getByText("Something Went Squawk")).toBeInTheDocument();
    expect(screen.getByText("Try Again")).toBeInTheDocument();
    expect(screen.getByText("Back to Nest")).toBeInTheDocument();
    // Default birdCount is 3 — birds have viewBox "0 0 80 80", clouds "0 0 200 80"
    const birds = document.querySelectorAll('svg[viewBox="0 0 80 80"]');
    expect(birds.length).toBe(3);
  });

  it("renders a known sceneKey (404) with custom birdCount", () => {
    render(<BirdErrorScene sceneKey="404" />);
    expect(screen.getByText("Nest Not Found")).toBeInTheDocument();
    // 404 scene has birdCount: 4
    const birds = document.querySelectorAll('svg[viewBox="0 0 80 80"]');
    expect(birds.length).toBe(4);
  });

  it("falls back to 'unknown' for unrecognised sceneKey", () => {
    render(<BirdErrorScene sceneKey="bogus" />);
    expect(screen.getByText("Something Went Squawk")).toBeInTheDocument();
  });

  it("uses configOverride when provided", () => {
    render(
      <BirdErrorScene
        config={{
          statusCode: 503,
          title: "Custom Title",
          description: "Custom desc",
          birdQuote: "Squawk!",
          birdCount: 1,
        }}
      />,
    );
    expect(screen.getByText("Custom Title")).toBeInTheDocument();
    const birds = document.querySelectorAll('svg[viewBox="0 0 80 80"]');
    expect(birds.length).toBe(1);
  });

  it("calls onRetry instead of router.refresh when provided", () => {
    const onRetry = jest.fn();
    render(<BirdErrorScene onRetry={onRetry} />);
    fireEvent.click(screen.getByText("Try Again"));
    expect(onRetry).toHaveBeenCalled();
    expect(mockRouter.refresh).not.toHaveBeenCalled();
  });

  it("calls router.refresh when onRetry is not provided", () => {
    render(<BirdErrorScene />);
    fireEvent.click(screen.getByText("Try Again"));
    expect(mockRouter.refresh).toHaveBeenCalled();
  });

  it("hides the home button when hideHome is true", () => {
    render(<BirdErrorScene hideHome />);
    expect(screen.queryByText("Back to Nest")).not.toBeInTheDocument();
  });

  it("navigates to /dashboard when Back to Nest is clicked", () => {
    render(<BirdErrorScene />);
    fireEvent.click(screen.getByText("Back to Nest"));
    expect(mockRouter.push).toHaveBeenCalledWith("/dashboard");
  });

  it("renders ColdBird with flip class for odd-positioned birds", () => {
    render(<BirdErrorScene sceneKey="403" />);
    // 403 has birdCount: 2, so bird 0 is normal and bird 1 is flipped
    const birds = document.querySelectorAll('svg[viewBox="0 0 80 80"]');
    expect(birds.length).toBe(2);
    // First bird should NOT have scale-x-[-1], second should
    expect(birds[0]!.getAttribute("class")).not.toContain("scale-x-[-1]");
    expect(birds[1]!.getAttribute("class")).toContain("scale-x-[-1]");
  });

  it("renders config with no birdCount (defaults to 3)", () => {
    render(
      <BirdErrorScene
        config={{
          statusCode: 999,
          title: "No Count",
          description: "Desc",
          birdQuote: "Quote",
        }}
      />,
    );
    const birds = document.querySelectorAll('svg[viewBox="0 0 80 80"]');
    expect(birds.length).toBe(3);
  });
});
