import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";

// ─── Configuration ──────────────────────────────────────────────────────────

const AWS_REGION = "ap-south-1";
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
const MAX_FILE_SIZE_MB = 5;
const PRESIGNED_URL_EXPIRY_SECONDS = 300; // 5 minutes

export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

// ─── S3 Client ──────────────────────────────────────────────────────────────

const s3 = new S3Client({
  region: AWS_REGION,
  requestChecksumCalculation: "WHEN_REQUIRED",
  responseChecksumValidation: "WHEN_REQUIRED",
});

// ─── Public API ─────────────────────────────────────────────────────────────

interface PresignedUploadResult {
  uploadUrl: string;
  publicUrl: string;
  key: string;
}

/**
 * Generates a presigned PUT URL for direct browser-to-S3 upload.
 *
 * @param keyPrefix  Full S3 key prefix (e.g. "virtual-profiles/user123/cust456")
 * @param fileSlug   Descriptive slug for the filename (e.g. "john_doe-male-28")
 * @param fileName   Original file name (used for extension)
 * @param contentType  MIME type of the file
 * @param fileSizeBytes  Size of the file in bytes
 */
export async function generatePresignedUploadUrl(
  keyPrefix: string,
  fileSlug: string,
  fileName: string,
  contentType: string,
  fileSizeBytes: number,
): Promise<PresignedUploadResult> {
  /* v8 ignore next -- env var always set at runtime */
  const BUCKET = process.env.AWS_S3_BUCKET ?? "";

  // Validate content type
  if (!ALLOWED_IMAGE_TYPES.includes(contentType as AllowedImageType)) {
    throw new Error(`Unsupported file type: ${contentType}. Allowed: ${ALLOWED_IMAGE_TYPES.join(", ")}`);
  }

  // Validate file size
  if (fileSizeBytes > MAX_FILE_SIZE_MB * 1024 * 1024) {
    throw new Error(`File too large. Maximum size: ${MAX_FILE_SIZE_MB}MB.`);
  }

  /* v8 ignore next -- pop() always returns a value for non-empty filename */
  const ext = fileName.split(".").pop()?.toLowerCase() || "jpg";
  const uniqueId = crypto.randomUUID();
  const key = `${keyPrefix}/${fileSlug}-${uniqueId}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, {
    expiresIn: PRESIGNED_URL_EXPIRY_SECONDS,
  });

  const publicUrl = `https://${BUCKET}.s3.${AWS_REGION}.amazonaws.com/${key}`;

  return { uploadUrl, publicUrl, key };
}

/**
 * Generates a presigned PUT URL for any file type (used for email attachments).
 * No MIME type restriction; max 25MB per file.
 */
export async function generateAttachmentPresignedUploadUrl(
  keyPrefix: string,
  fileName: string,
  contentType: string,
  fileSizeBytes: number,
): Promise<PresignedUploadResult> {
  const BUCKET = process.env.AWS_S3_BUCKET ?? "";
  const MAX_ATTACHMENT_MB = 25;

  if (fileSizeBytes > MAX_ATTACHMENT_MB * 1024 * 1024) {
    throw new Error(`File too large. Maximum attachment size: ${MAX_ATTACHMENT_MB}MB.`);
  }

  const ext = fileName.split(".").pop()?.toLowerCase() || "bin";
  const uniqueId = crypto.randomUUID();
  const safeName = fileName.replace(/[^a-zA-Z0-9._-]/g, "_").slice(0, 80);
  const key = `${keyPrefix}/${uniqueId}-${safeName}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
  });

  const uploadUrl = await getSignedUrl(s3, command, {
    expiresIn: PRESIGNED_URL_EXPIRY_SECONDS,
  });

  const publicUrl = `https://${BUCKET}.s3.${AWS_REGION}.amazonaws.com/${key}`;
  return { uploadUrl, publicUrl, key };
}
