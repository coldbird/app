import { describe, it, expect, jest } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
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

jest.mock("@tabler/icons-react", () => ({
  IconPlus: (props: React.SVGAttributes<SVGElement>) => <svg data-testid="icon-plus" {...props} />,
  IconLoader2: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-loader" {...props} />
  ),
  IconTrash: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-trash" {...props} />
  ),
  IconChevronLeft: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-chevron-left" {...props} />
  ),
  IconChevronRight: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-chevron-right" {...props} />
  ),
  IconChevronDown: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-chevron-down" {...props} />
  ),
  IconCircleCheck: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-check" {...props} />
  ),
  IconCircleX: (props: React.SVGAttributes<SVGElement>) => (
    <svg data-testid="icon-x" {...props} />
  ),
}));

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

// ---------------------------------------------------------------------------
// Imports — components under test
// ---------------------------------------------------------------------------

import { PageHeader } from "@/components/shared/page-header";
import { EmptyState } from "@/components/shared/empty-state";
import { FormErrorBanner, FieldError } from "@/components/shared/form-errors";
import { SubmitButton } from "@/components/shared/submit-button";
import { ConfirmDeleteDialog } from "@/components/shared/confirm-delete-dialog";
import { SettingsCard } from "@/components/shared/settings-card";
import { Logo } from "@/components/shared/logo";
import { Pagination } from "@/components/shared/pagination";
import { ComingSoonGrid } from "@/components/shared/coming-soon-grid";
import { AuthSuccessCard } from "@/components/shared/auth-success-card";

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
    expect(screen.getByTestId("icon-loader")).toBeInTheDocument();
    expect(screen.getByText("Saving...")).toBeInTheDocument();
  });

  it("is disabled when isPending or disabled prop", () => {
    const { rerender } = render(<SubmitButton isPending={true}>Go</SubmitButton>);
    expect(screen.getByRole("button")).toBeDisabled();

    rerender(<SubmitButton isPending={false} disabled>Go</SubmitButton>);
    expect(screen.getByRole("button")).toBeDisabled();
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
    expect(screen.getByTestId("icon-check")).toBeInTheDocument();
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
