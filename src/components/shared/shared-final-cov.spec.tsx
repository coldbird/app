/**
 * Final coverage gaps for shared components.
 *
 * Targets:
 *  - ImageUpload: drag events (dragover, dragleave, drop), file validation (size, type), upload error
 *  - TagMultiSelect: tag toggle callback, empty state
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { render, screen, fireEvent, act, waitFor } from "@testing-library/react";
import React from "react";

// ── UI mocks ──────────────────────────────────────────────────
jest.mock("@/components/ui/button", () => ({
  Button: ({ children, onClick, disabled, ...p }: any) => (
    <button onClick={onClick} disabled={disabled} {...p}>{children}</button>
  ),
}));
jest.mock("@/components/ui/badge", () => ({
  Badge: ({ children, ...p }: any) => <span data-testid="badge" {...p}>{children}</span>,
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

// ── Icon stubs ────────────────────────────────────────────────
jest.mock("@tabler/icons-react", () =>
  new Proxy({}, { get: (_t, name) => (props: any) => <svg data-testid={`icon-${String(name)}`} {...props} /> }),
);

// ── Sonner mock ───────────────────────────────────────────────
const mockToast = { success: jest.fn<any>(), error: jest.fn<any>(), warning: jest.fn<any>() };
jest.mock("sonner", () => ({ toast: mockToast }));

// ── cn mock ───────────────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
}));

// ── jsdom polyfills ──────────────────────────────────────────────
global.URL.createObjectURL = jest.fn(() => "blob:http://localhost/fake");
global.URL.revokeObjectURL = jest.fn();

beforeEach(() => {
  jest.clearAllMocks();
});

// ─────────────────────────────────────────────────────────────────────────
// ImageUpload
// ─────────────────────────────────────────────────────────────────────────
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

  it("renders drop zone in idle state", () => {
    renderUpload();
    expect(screen.getByText(/Drop an image here/)).toBeInTheDocument();
  });

  it("sets dragActive on dragover", () => {
    renderUpload();
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    fireEvent.dragOver(dropZone);
    // dragActive adds border-primary class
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
    // Create a file > 5MB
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

  it("ignores drop when disabled", async () => {
    renderUpload({ disabled: true });
    const dropZone = screen.getByText(/Drop an image here/).closest("button")!;
    const file = new File(["px"], "img.png", { type: "image/png" });

    await act(async () => {
      fireEvent.drop(dropZone, { dataTransfer: { files: [file] } });
    });

    expect(mockGetUploadUrl).not.toHaveBeenCalled();
  });

  it("renders preview when value is provided", () => {
    renderUpload({ value: "https://cdn.example.com/existing.jpg" });
    const img = screen.getByAltText("Upload preview") as HTMLImageElement;
    expect(img.src).toBe("https://cdn.example.com/existing.jpg");
  });

  it("handles remove button click", () => {
    renderUpload({ value: "https://cdn.example.com/existing.jpg" });
    // Find the trash/remove button (it's the second button without specific text)
    const buttons = screen.getAllByRole("button");
    const removeBtn = buttons.find((b) => !b.textContent?.includes("Replace"));
    expect(removeBtn).toBeDefined();
    fireEvent.click(removeBtn!);
    expect(mockOnChange).toHaveBeenCalledWith(null);
  });
});

// ─────────────────────────────────────────────────────────────────────────
// TagMultiSelect
// ─────────────────────────────────────────────────────────────────────────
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
    render(
      <TagMultiSelect options={options} value={[]} onChange={mockOnChange} />,
    );
    expect(screen.getByText("Select tags…")).toBeInTheDocument();
  });

  it("renders custom placeholder", () => {
    render(
      <TagMultiSelect options={options} value={[]} onChange={mockOnChange} placeholder="Choose…" />,
    );
    expect(screen.getByText("Choose…")).toBeInTheDocument();
  });

  it("shows selected count text for single tag", () => {
    render(
      <TagMultiSelect options={options} value={["t1"]} onChange={mockOnChange} />,
    );
    expect(screen.getByText("1 tag selected")).toBeInTheDocument();
  });

  it("shows selected count text for multiple tags", () => {
    render(
      <TagMultiSelect options={options} value={["t1", "t2"]} onChange={mockOnChange} />,
    );
    expect(screen.getByText("2 tags selected")).toBeInTheDocument();
  });

  it("toggles tag on (adds to selection)", () => {
    render(
      <TagMultiSelect options={options} value={["t1"]} onChange={mockOnChange} />,
    );
    const priorityItem = screen.getByTestId("command-item-Priority");
    fireEvent.click(priorityItem);
    expect(mockOnChange).toHaveBeenCalledWith(["t1", "t2"]);
  });

  it("toggles tag off (removes from selection)", () => {
    render(
      <TagMultiSelect options={options} value={["t1", "t2"]} onChange={mockOnChange} />,
    );
    const vipItem = screen.getByTestId("command-item-VIP");
    fireEvent.click(vipItem);
    expect(mockOnChange).toHaveBeenCalledWith(["t2"]);
  });

  it("removes tag via badge X button", () => {
    render(
      <TagMultiSelect options={options} value={["t1", "t2"]} onChange={mockOnChange} />,
    );
    // Find the X button in VIP badge area
    const badges = screen.getAllByTestId("badge");
    const vipBadge = badges.find((b) => b.textContent?.includes("VIP"));
    expect(vipBadge).toBeDefined();
    const removeBtn = vipBadge!.querySelector("button")!;
    fireEvent.click(removeBtn);
    expect(mockOnChange).toHaveBeenCalledWith(["t2"]);
  });

  it("falls back to id when option label not found", () => {
    render(
      <TagMultiSelect options={options} value={["unknown-id"]} onChange={mockOnChange} />,
    );
    // The getLabel function falls back to the raw id
    expect(screen.getByText("unknown-id")).toBeInTheDocument();
  });
});
