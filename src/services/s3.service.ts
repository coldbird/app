import { S3Client, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "crypto";

// ─── Configuration ──────────────────────────────────────────────────────────

const AWS_REGION = "ap-south-1";
const BUCKET = process.env.AWS_S3_BUCKET!;
const ALLOWED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif"] as const;
const MAX_FILE_SIZE_MB = 5;
const PRESIGNED_URL_EXPIRY_SECONDS = 300; // 5 minutes

export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

// ─── S3 Client Singleton ────────────────────────────────────────────────────

const globalForS3 = globalThis as unknown as { s3Client: S3Client | undefined };

function createS3Client() {
  return new S3Client({
    region: AWS_REGION,
    requestChecksumCalculation: "WHEN_REQUIRED",
    responseChecksumValidation: "WHEN_REQUIRED",
  });
}

const s3 = globalForS3.s3Client ?? createS3Client();
if (process.env.NODE_ENV !== "production") globalForS3.s3Client = s3;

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
  // Validate content type
  if (!ALLOWED_IMAGE_TYPES.includes(contentType as AllowedImageType)) {
    throw new Error(`Unsupported file type: ${contentType}. Allowed: ${ALLOWED_IMAGE_TYPES.join(", ")}`);
  }

  // Validate file size
  if (fileSizeBytes > MAX_FILE_SIZE_MB * 1024 * 1024) {
    throw new Error(`File too large. Maximum size: ${MAX_FILE_SIZE_MB}MB.`);
  }

  const ext = fileName.split(".").pop()?.toLowerCase() || "jpg";
  const uniqueId = crypto.randomUUID();
  const key = `${keyPrefix}/${fileSlug}-${uniqueId}.${ext}`;

  const command = new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    ContentType: contentType,
    ACL: 'public-read'
  });

  const uploadUrl = await getSignedUrl(s3, command, {
    expiresIn: PRESIGNED_URL_EXPIRY_SECONDS,
  });

  const publicUrl = `https://${BUCKET}.s3.${AWS_REGION}.amazonaws.com/${key}`;

  return { uploadUrl, publicUrl, key };
}
