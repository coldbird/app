/**
 * Centralized mocks for @/components/shared/* components.
 *
 * All shared components are stubbed with minimal HTML that preserves
 * essential props for testing — titles, actions, callbacks, open state, etc.
 *
 * Usage in jest.setup.ts:
 *   jest.mock("@/components/shared", () => require("@/test-utils/mock-shared-components"));
 */

import React from "react";

/* ── Types ────────────────────────────────────────────────────────────────── */

interface PageHeaderProps {
  readonly children?: React.ReactNode;
  readonly title: string;
  readonly description?: string;
}

interface EmptyStateProps {
  readonly title: string;
  readonly description?: string;
  readonly onAction?: () => void;
  readonly actionLabel?: string;
  readonly icon?: React.ReactNode;
}

interface ConfirmDeleteDialogProps {
  readonly open: boolean;
  readonly onOpenChange?: (open: boolean) => void;
  readonly onConfirm: () => void;
  readonly title?: string;
  readonly description?: string;
  readonly loading?: boolean;
}

interface PaginationProps {
  readonly page: number;
  readonly totalPages: number;
  readonly onPageChange: (page: number) => void;
}

interface StatusBadgeProps {
  readonly status: string;
  readonly className?: string;
}

interface ProviderBadgeProps {
  readonly provider: string;
  readonly className?: string;
}

interface SubmitButtonProps {
  readonly children: React.ReactNode;
  readonly isPending?: boolean;
  readonly disabled?: boolean;
  readonly type?: "button" | "submit" | "reset";
  readonly onClick?: () => void;
}

interface ImageUploadProps {
  readonly value?: string;
  readonly onChange?: (url: string) => void;
  readonly label?: string;
}

interface FormErrorsProps {
  readonly errors?: ReadonlyArray<string>;
}

interface TagMultiSelectProps {
  readonly value: ReadonlyArray<string>;
  readonly onChange: (tags: ReadonlyArray<string>) => void;
  readonly options: ReadonlyArray<{ readonly id: string; readonly name: string }>;
}

/* ── Mocks ────────────────────────────────────────────────────────────────── */

function PageHeader({ children, title, description }: PageHeaderProps): React.JSX.Element {
  return (
    <div data-testid="page-header">
      <h1>{title}</h1>
      {description && <p>{description}</p>}
      {children}
    </div>
  );
}

function EmptyState({ title, description, onAction, actionLabel }: EmptyStateProps): React.JSX.Element {
  return (
    <div data-testid="empty-state">
      <p>{title}</p>
      {description && <p>{description}</p>}
      {onAction && actionLabel && (
        <button onClick={onAction}>{actionLabel}</button>
      )}
    </div>
  );
}

function ConfirmDeleteDialog({
  open,
  onConfirm,
  title,
  description,
}: ConfirmDeleteDialogProps): React.JSX.Element | null {
  if (!open) return null;
  return (
    <div data-testid="confirm-delete">
      {title && <span>{title}</span>}
      {description && <p>{description}</p>}
      <button onClick={onConfirm}>Confirm</button>
    </div>
  );
}

function MockPagination({ page, onPageChange, totalPages }: PaginationProps): React.JSX.Element {
  return (
    <div data-testid="pagination">
      <span>Page {page} of {totalPages}</span>
      <button onClick={() => onPageChange(page + 1)} disabled={page >= totalPages}>
        Next
      </button>
    </div>
  );
}

function StatusBadge({ status }: StatusBadgeProps): React.JSX.Element {
  return <span data-testid="status-badge">{status}</span>;
}

function ProviderBadge({ provider }: ProviderBadgeProps): React.JSX.Element {
  return <span data-testid="provider-badge">{provider}</span>;
}

function SubmitButton({ children, isPending, disabled, ...props }: SubmitButtonProps): React.JSX.Element {
  return (
    <button disabled={isPending || disabled} {...props}>
      {isPending ? "Loading..." : children}
    </button>
  );
}

function ImageUpload({ onChange, label }: ImageUploadProps): React.JSX.Element {
  return (
    <div
      data-testid="image-upload"
      onClick={() => onChange?.("https://test.example.com/photo.jpg")}
    >
      {label}
    </div>
  );
}

function FormErrors({ errors }: FormErrorsProps): React.JSX.Element | null {
  if (!errors?.length) return null;
  return (
    <ul data-testid="form-errors">
      {errors.map((error) => (
        <li key={error}>{error}</li>
      ))}
    </ul>
  );
}

function TagMultiSelect({ value, onChange, options }: TagMultiSelectProps): React.JSX.Element {
  return (
    <div data-testid="tag-multi-select">
      {options.map((opt) => (
        <label key={opt.id}>
          <input
            type="checkbox"
            checked={value.includes(opt.id)}
            onChange={(e) => {
              if (e.target.checked) {
                onChange([...value, opt.id]);
              } else {
                onChange(value.filter((v) => v !== opt.id));
              }
            }}
          />
          {opt.name}
        </label>
      ))}
    </div>
  );
}

function AuthSuccessCard({ children }: { readonly children?: React.ReactNode }): React.JSX.Element {
  return <div data-testid="auth-success-card">{children}</div>;
}

function Logo(): React.JSX.Element {
  return <div data-testid="logo">Logo</div>;
}

function SettingsCard({ children, title }: { readonly children?: React.ReactNode; readonly title?: string }): React.JSX.Element {
  return (
    <div data-testid="settings-card">
      {title && <h3>{title}</h3>}
      {children}
    </div>
  );
}

function ComingSoonGrid(): React.JSX.Element {
  return <div data-testid="coming-soon-grid">Coming Soon</div>;
}

const TagOption = {};

module.exports = {
  AuthSuccessCard,
  ComingSoonGrid,
  ConfirmDeleteDialog,
  EmptyState,
  FormErrors,
  ImageUpload,
  Logo,
  PageHeader,
  Pagination: MockPagination,
  ProviderBadge,
  SettingsCard,
  StatusBadge,
  SubmitButton,
  TagMultiSelect,
  TagOption,
};
