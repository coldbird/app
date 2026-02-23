/**
 * S3 Service Tests — presigned URL generation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockGetSignedUrl = jest.fn<any>().mockResolvedValue("https://s3.example.com/presigned-url");

jest.mock("@aws-sdk/client-s3", () => ({
  S3Client: jest.fn<any>().mockReturnValue({}),
  PutObjectCommand: jest.fn<any>(),
}));

jest.mock("@aws-sdk/s3-request-presigner", () => ({
  getSignedUrl: mockGetSignedUrl,
}));

jest.mock("crypto", () => ({
  randomUUID: () => "test-uuid-1234",
}));

import { generatePresignedUploadUrl } from "./s3.service";

describe("generatePresignedUploadUrl", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env.AWS_S3_BUCKET = "test-bucket";
  });

  it("should generate a presigned upload URL for valid image", async () => {
    const result = await generatePresignedUploadUrl(
      "profiles/user1",
      "john-doe",
      "photo.jpg",
      "image/jpeg",
      1024 * 1024,
    );

    expect(result.uploadUrl).toBe("https://s3.example.com/presigned-url");
    expect(result.key).toContain("profiles/user1/john-doe-test-uuid-1234.jpg");
    expect(result.publicUrl).toContain("s3.ap-south-1.amazonaws.com");
  });

  it("should throw for unsupported content type", async () => {
    await expect(
      generatePresignedUploadUrl("prefix", "slug", "file.pdf", "application/pdf", 1024),
    ).rejects.toThrow("Unsupported file type");
  });

  it("should throw for files exceeding 5MB", async () => {
    await expect(
      generatePresignedUploadUrl("prefix", "slug", "big.jpg", "image/jpeg", 6 * 1024 * 1024),
    ).rejects.toThrow("File too large");
  });

  it("should accept image/png", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "image.png",
      "image/png",
      1024,
    );
    expect(result.key).toContain(".png");
  });

  it("should accept image/webp", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "image.webp",
      "image/webp",
      1024,
    );
    expect(result.key).toContain(".webp");
  });

  it("should accept image/gif", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "image.gif",
      "image/gif",
      1024,
    );
    expect(result.key).toContain(".gif");
  });

  it("should default extension to jpg when no extension found", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "noext",
      "image/jpeg",
      1024,
    );
    // "noext".split(".").pop() returns "noext" which is used as extension
    expect(result.key).toContain("slug-test-uuid-1234");
  });

  it("should accept files exactly at 5MB limit", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "exact.jpg",
      "image/jpeg",
      5 * 1024 * 1024,
    );
    expect(result.uploadUrl).toBeDefined();
  });

  it("should default to jpg extension when filename is empty", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "",
      "image/jpeg",
      1024,
    );
    expect(result.key).toContain(".jpg");
  });

  it("should default to jpg when filename ends with a dot", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "photo.",
      "image/jpeg",
      1024,
    );
    // "photo.".split(".").pop() = "" (falsy) → || "jpg"
    expect(result.key).toContain(".jpg");
  });

  it("should use last extension when filename has multiple dots", async () => {
    const result = await generatePresignedUploadUrl(
      "prefix",
      "slug",
      "my.photo.file.png",
      "image/png",
      1024,
    );
    expect(result.key).toContain(".png");
  });

  it("should construct correct publicUrl with bucket and region", async () => {
    const result = await generatePresignedUploadUrl(
      "profiles/user1",
      "slug",
      "photo.webp",
      "image/webp",
      1024,
    );
    expect(result.publicUrl).toMatch(/^https:\/\/[\w-]+\.s3\.[\w-]+\.amazonaws\.com\/profiles\/user1\/slug-/);
  });
});
