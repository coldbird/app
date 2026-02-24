/**
 * Upload Actions Tests
 *
 * Tests for getProfileImageUploadUrlAction — presigned S3 URL generation.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

/* ── Mocks ────────────────────────────────────────────────────────────────── */

const mockGeneratePresignedUploadUrl = jest.fn<any>();
jest.mock("@/services/s3.service", () => ({
  generatePresignedUploadUrl: mockGeneratePresignedUploadUrl,
}));

const mockToAsciiUnderscore = jest.fn<any>();
jest.mock("@/lib/utils", () => {
  const actual = jest.requireActual("@/lib/utils") as Record<string, unknown>;
  return {
    ...actual,
    toAsciiUnderscore: (...args: unknown[]) => mockToAsciiUnderscore(...args),
  };
});

import { getProfileImageUploadUrlAction } from "@/actions/upload.actions";
import { mockSession, mockNoSession } from "@/test-utils/action-helpers";

/* ── Setup ────────────────────────────────────────────────────────────────── */

beforeEach(() => {
  jest.clearAllMocks();
  mockSession("user-1");
  const { toAsciiUnderscore: realImpl } = jest.requireActual("@/lib/utils") as {
    toAsciiUnderscore: (s: string) => string;
  };
  mockToAsciiUnderscore.mockImplementation(realImpl);
});

const METADATA = {
  customerId: "cust-1",
  firstName: "John",
  lastName: "Doe",
  gender: "Male",
  age: "30",
};

describe("getProfileImageUploadUrlAction", () => {
  it("should return presigned upload and public URLs on success", async () => {
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      METADATA,
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(true);
    expect(result.data).toEqual({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/user-1/cust-1",
      "john_doe-male-30",
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });

  it("should fail when not authenticated", async () => {
    mockNoSession();

    const result = await getProfileImageUploadUrlAction(
      METADATA,
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Not authenticated.");
  });

  it("should return error when service throws", async () => {
    mockGeneratePresignedUploadUrl.mockRejectedValue(new Error("S3 connection failed"));

    const result = await getProfileImageUploadUrlAction(
      METADATA,
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("S3 connection failed");
  });

  it("should handle metadata with missing optional fields", async () => {
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      { customerId: "cust-1", firstName: "Jane", lastName: "Smith" },
      "avatar.png",
      "image/png",
      2048,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/user-1/cust-1",
      "jane_smith-unspecified-0",
      "avatar.png",
      "image/png",
      2048,
    );
  });

  it("should use 'unspecified' when gender is empty string (|| fallback)", async () => {
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      { customerId: "cust-1", firstName: "Alice", lastName: "Brown", gender: "" },
      "img.jpg",
      "image/jpeg",
      512,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/user-1/cust-1",
      "alice_brown-unspecified-0",
      "img.jpg",
      "image/jpeg",
      512,
    );
  });

  it("should use 'unknown' when name produces empty string from toAsciiUnderscore (|| fallback)", async () => {
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      { customerId: "cust-1", firstName: "", lastName: "" },
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/user-1/cust-1",
      "unknown-unspecified-0",
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });

  it("should use 'no-customer' when customerId is empty string (|| fallback)", async () => {
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      { customerId: "", firstName: "John", lastName: "Doe" },
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/user-1/no-customer",
      "john_doe-unspecified-0",
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });

  it("should return generic error for non-Error throws", async () => {
    mockGeneratePresignedUploadUrl.mockRejectedValue("unexpected");

    const result = await getProfileImageUploadUrlAction(
      METADATA,
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(false);
    expect(result.error).toBe("Failed to generate upload URL.");
  });

  it("should fallback to 'unknown' via || when toAsciiUnderscore returns empty string (L33 branch)", async () => {
    mockToAsciiUnderscore.mockReturnValueOnce("");
    mockGeneratePresignedUploadUrl.mockResolvedValue({
      uploadUrl: "https://s3.example.com/upload",
      publicUrl: "https://cdn.example.com/image.jpg",
    });

    const result = await getProfileImageUploadUrlAction(
      METADATA,
      "photo.jpg",
      "image/jpeg",
      1024,
    );

    expect(result.success).toBe(true);
    expect(mockGeneratePresignedUploadUrl).toHaveBeenCalledWith(
      "virtual-profiles/user-1/cust-1",
      "unknown-male-30",
      "photo.jpg",
      "image/jpeg",
      1024,
    );
  });
});
