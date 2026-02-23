/**
 * DomainFilterBar branch/function coverage tests — 10B 1F
 * Separate file because the batch spec globally mocks this component.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent } from "@testing-library/react";
import React from "react";

// ── UI primitives ────────────────────────────────────────────
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
}));
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, variant, ...props }: any) => (
    <button onClick={onClick} disabled={disabled} data-variant={variant} {...props}>{children}</button>
  ),
}));

// ── Icons (proxy) ─────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, {
    get: (_t, prop) => {
      if (typeof prop === "string" && prop.startsWith("Icon")) {
        return (props: any) => <svg data-testid={`icon-${prop}`} {...props} />;
      }
      return undefined;
    },
  }),
);

// ── ui-constants ──────────────────────────────────────────────
jest.mock("@/lib/ui-constants", () => ({
  NS_STATUS_CONFIG: {
    ASSIGNED: { label: "Assigned", bg: "bg-assigned" },
    PENDING: { label: "Pending", bg: "bg-pending" },
  },
  NS_STATUS_OPTIONS: ["ASSIGNED", "PENDING"],
  DNS_STATUS_CONFIG: {
    VERIFIED: { label: "Verified", bg: "bg-verified" },
    PENDING: { label: "Pending", bg: "bg-pending" },
  },
  DNS_STATUS_OPTIONS: ["VERIFIED", "PENDING"],
}));

import { DomainFilterBar } from "@/components/domains/domain-filter-bar";

beforeEach(() => {
  jest.clearAllMocks();
});

describe("DomainFilterBar branch/function coverage", () => {
  const onFiltersChange = jest.fn<any>();
  const baseFilters = { nsStatuses: [] as string[], dnsStatuses: [] as string[] };

  it("renders NS status All with total count", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3, PENDING: 2 }} dnsStatusCounts={{ VERIFIED: 4 }} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    expect(screen.getByText("All (5)")).toBeDefined();
    expect(screen.getByText("All (4)")).toBeDefined();
  });

  it("renders NS status badges with counts", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    expect(screen.getByText("Assigned (3)")).toBeDefined();
  });

  it("clicking NS status badge toggles it", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("Assigned (3)"));
    expect(onFiltersChange).toHaveBeenCalledWith(expect.objectContaining({ nsStatuses: ["ASSIGNED"] }));
  });

  it("clicking selected NS status deselects it", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={{ nsStatuses: ["ASSIGNED"], dnsStatuses: [] }} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("Assigned (3)"));
    expect(onFiltersChange).toHaveBeenCalledWith(expect.objectContaining({ nsStatuses: [] }));
  });

  it("clicking DNS status badge toggles it", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{ VERIFIED: 5 }} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("Verified (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith(expect.objectContaining({ dnsStatuses: ["VERIFIED"] }));
  });

  it("NS status All clears ns filters", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={{ nsStatuses: ["ASSIGNED"], dnsStatuses: [] }} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("All (3)"));
    expect(onFiltersChange).toHaveBeenCalledWith(expect.objectContaining({ nsStatuses: [] }));
  });

  it("DNS status All clears dns filters", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{ VERIFIED: 5 }} filters={{ nsStatuses: [], dnsStatuses: ["VERIFIED"] }} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("All (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith(expect.objectContaining({ dnsStatuses: [] }));
  });

  it("shows Clear filters when any filter active", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={{ nsStatuses: ["ASSIGNED"], dnsStatuses: [] }} onFiltersChange={onFiltersChange} />);
    expect(screen.getByText("Clear filters")).toBeDefined();
  });

  it("clear filters resets all", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={{ nsStatuses: ["ASSIGNED"], dnsStatuses: [] }} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("Clear filters"));
    expect(onFiltersChange).toHaveBeenCalledWith({ nsStatuses: [], dnsStatuses: [] });
  });

  it("hides Clear filters when no filters", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{}} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    expect(screen.queryByText("Clear filters")).toBeNull();
  });

  it("renders DNS Pending badge with count", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{ PENDING: 2 }} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    expect(screen.getByText("Pending (2)")).toBeDefined();
  });

  it("shows zero count for status not in counts via ?? 0", () => {
    // ASSIGNED is in NS_STATUS_OPTIONS but not in nsStatusCounts → count is 0 via ?? 0
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{}} filters={baseFilters} onFiltersChange={onFiltersChange} />);
    expect(screen.getByText("Assigned (0)")).toBeDefined();
    // Both NS and DNS have "Pending" status, so use getAllByText
    expect(screen.getAllByText("Pending (0)").length).toBe(2);
  });

  it("active NS badge does not get config bg class (ternary false side)", () => {
    render(<DomainFilterBar nsStatusCounts={{ ASSIGNED: 3 }} dnsStatusCounts={{}} filters={{ nsStatuses: ["ASSIGNED"], dnsStatuses: [] }} onFiltersChange={onFiltersChange} />);
    const badge = screen.getByText("Assigned (3)");
    // Active badge: variant="default", className should NOT include config.bg
    expect(badge.className).not.toContain("bg-assigned");
  });

  it("active DNS badge does not get config bg class", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{ VERIFIED: 4 }} filters={{ nsStatuses: [], dnsStatuses: ["VERIFIED"] }} onFiltersChange={onFiltersChange} />);
    const badge = screen.getByText("Verified (4)");
    expect(badge.className).not.toContain("bg-verified");
  });

  it("clicking DNS status deselects it (toggle off)", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{ VERIFIED: 5 }} filters={{ nsStatuses: [], dnsStatuses: ["VERIFIED"] }} onFiltersChange={onFiltersChange} />);
    fireEvent.click(screen.getByText("Verified (5)"));
    expect(onFiltersChange).toHaveBeenCalledWith(expect.objectContaining({ dnsStatuses: [] }));
  });

  it("hasAnyFilter is true when only dnsStatuses are set", () => {
    render(<DomainFilterBar nsStatusCounts={{}} dnsStatusCounts={{ VERIFIED: 5 }} filters={{ nsStatuses: [], dnsStatuses: ["VERIFIED"] }} onFiltersChange={onFiltersChange} />);
    expect(screen.getByText("Clear filters")).toBeDefined();
  });
});
