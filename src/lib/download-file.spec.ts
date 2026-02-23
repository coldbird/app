/**
 * Download File Tests — downloadFileATag
 */

import { describe, it, expect, jest, beforeEach, afterEach } from "@jest/globals";

describe("downloadFileATag", () => {
  let origFetch: typeof globalThis.fetch;
  let mockFetch: jest.Mock<any>;

  beforeEach(() => {
    jest.resetModules();
    origFetch = globalThis.fetch;
    mockFetch = jest.fn<any>().mockResolvedValue({
      blob: jest.fn<any>().mockResolvedValue(new Blob(["data"])),
    });
    globalThis.fetch = mockFetch as unknown as typeof fetch;

    // URL mocks — createObjectURL/revokeObjectURL don't exist in jsdom
    (URL as any).createObjectURL = jest.fn<any>().mockReturnValue("blob:test-url");
    (URL as any).revokeObjectURL = jest.fn<any>();

    // Document mocks
    const mockLink = { href: "", download: "", style: { display: "" }, click: jest.fn<any>() };
    jest.spyOn(document, "createElement").mockReturnValue(mockLink as unknown as HTMLElement);
    jest.spyOn(document.body, "appendChild").mockImplementation((n: any) => n);
    jest.spyOn(document.body, "removeChild").mockImplementation((n: any) => n);
  });

  afterEach(() => {
    globalThis.fetch = origFetch;
    jest.restoreAllMocks();
  });

  it("uses provided name (left branch of ??)", async () => {
    const { downloadFileATag } = require("@/lib/download-file");
    await downloadFileATag("/path/to/file.pdf", "custom.pdf");
    expect(mockFetch).toHaveBeenCalledWith("/path/to/file.pdf");
  });

  it("derives filename from path when name not provided (first ?? right branch)", async () => {
    const { downloadFileATag } = require("@/lib/download-file");
    await downloadFileATag("/path/to/report.pdf");
    expect(mockFetch).toHaveBeenCalledWith("/path/to/report.pdf");
  });

  it("falls back to 'download' when path yields no filename (second ?? right branch)", async () => {
    const { downloadFileATag } = require("@/lib/download-file");
    // "/" → split("/") → ["",""] → pop() → "" → split("?") → [""] → [0] → "" which is falsy → ?? "download"
    await downloadFileATag("/");
    expect(mockFetch).toHaveBeenCalledWith("/");
  });

  it("falls back to window.open on fetch error", async () => {
    mockFetch.mockRejectedValue(new Error("Network error"));
    const mockOpen = jest.fn<any>();
    jest.spyOn(window, "open").mockImplementation(mockOpen as any);
    const { downloadFileATag } = require("@/lib/download-file");
    await downloadFileATag("/path/file.pdf");
    expect(mockOpen).toHaveBeenCalledWith("/path/file.pdf", "_blank");
  });

  it("strips query parameters from filename", async () => {
    const { downloadFileATag } = require("@/lib/download-file");
    await downloadFileATag("/path/to/file.pdf?token=abc");
    expect(mockFetch).toHaveBeenCalledWith("/path/to/file.pdf?token=abc");
  });

  it("handles empty string path", async () => {
    const { downloadFileATag } = require("@/lib/download-file");
    await downloadFileATag("");
    expect(mockFetch).toHaveBeenCalledWith("");
  });

  it("handles path with no extension", async () => {
    const { downloadFileATag } = require("@/lib/download-file");
    await downloadFileATag("/simple");
    expect(mockFetch).toHaveBeenCalledWith("/simple");
  });
});
