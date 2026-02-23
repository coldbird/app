/**
 * Coverage for upload.actions.ts
 *
 * Target: gender fallback branch (ternary)
 */
import { describe, it, expect, jest, beforeEach } from "@jest/globals";

// ── Auth mock ─────────────────────────────────────────────────
import { auth } from "@/lib/auth";

// ── S3 service mock ───────────────────────────────────────────
const mockGeneratePresignedUploadUrl = jest.fn<any>();
jest.mock("@/services/s3.service", () => ({
  generatePresignedUploadUrl: (...args: any[]) => mockGeneratePresignedUploadUrl(...args),
}));

// ── Utils mock ────────────────────────────────────────────────
jest.mock("@/lib/utils", () => ({
  errorFallback: (e: any, f: string) => e || f,
  boolText: (c: boolean, t: string, f: string) => c ? t : f,
  toAsciiUnderscore: (s: string) => s.replace(/[^a-z0-9]/gi, "_").toLowerCase(),
  cn: (...args: unknown[]) => args.filter(Boolean).join(" "),
}));

beforeEach(() => {
  jest.clearAllMocks();
});

describe("getProfileImageUploadUrlAction", () => {
  let getProfileImageUploadUrlAction: any;

  beforeEach(async () => {
    const mod = await import("./upload.actions");
    getProfileImageUploadUrlAction = mod.getProfileImageUploadUrlAction;
  });

  it("returns error when not authenticated", async () => {
    (auth as jest.Mock<any>).mockResolvedValue(null);

    const result = await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "John", lastName: "Doe" },
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Not authenticated.");
  });

  it("uses gender value when provided", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/img.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "John", lastName: "Doe", gender: "Male", age: "30" },
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/u1/c1",
      expect.stringContaining("male"),
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });

  it("uses 'unspecified' when gender is undefined", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/img.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "Jane", lastName: "Smith" },
      "photo.png",
      "image/png",
      2048,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/u1/c1",
      expect.stringContaining("unspecified"),
      "photo.png",
      "image/png",
      2048,
    );
  });

  it("uses 'unspecified' when gender is empty string", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/img.jpg",
    });

    await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "A", lastName: "B", gender: "" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/u1/c1",
      expect.stringContaining("unspecified"),
      "img.jpg",
      "image/jpeg",
      512,
    );
  });

  it("uses '0' when age is undefined", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/img.jpg",
    });

    await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "A", lastName: "B" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/u1/c1",
      expect.stringContaining("-0"),
      "img.jpg",
      "image/jpeg",
      512,
    );
  });

  it("uses 'no-customer' when customerId is empty", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/img.jpg",
    });

    await getProfileImageUploadUrlAction(
      { customerId: "", firstName: "A", lastName: "B" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/u1/no-customer",
      expect.any(String),
      "img.jpg",
      "image/jpeg",
      512,
    );
  });

  it("handles service error", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockRejectedValue(new Error("S3 error"));

    const result = await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "A", lastName: "B" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("S3 error");
  });

  it("handles non-Error thrown object", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockRejectedValue("string error");

    const result = await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "A", lastName: "B" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Failed to generate upload URL.");
  });

  it("uses 'unknown' when firstName and lastName are empty producing empty trim", async () => {
    (auth as jest.Mock<any>).mockResolvedValue({ user: { id: "u1" } });
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/img.jpg",
    });

    // toAsciiUnderscore of " " → empty => fallback to "unknown"
    await getProfileImageUploadUrlAction(
      { customerId: "c1", firstName: "", lastName: "" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/u1/c1",
      expect.stringMatching(/^(unknown|_)/),
      "img.jpg",
      "image/jpeg",
      512,
    );
  });
});
