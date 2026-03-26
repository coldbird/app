"use server";

import { auth } from "@/lib/auth";
import { generatePresignedUploadUrl, generateAttachmentPresignedUploadUrl } from "@/services/s3.service";
import { toAsciiUnderscore } from "@/lib/utils";
import type { ActionResult } from "@/types";

export interface PresignedUrlData {
  uploadUrl: string;
  publicUrl: string;
}

/**
 * Profile-specific upload action.
 * Key structure: virtual-profiles/{userId}/{customerId}/{name}-{gender}-{age}-{uuid}.{ext}
 */
export async function getProfileImageUploadUrlAction(
  metadata: {
    customerId: string;
    firstName: string;
    lastName: string;
    gender?: string;
    age?: string;
  },
  fileName: string,
  contentType: string,
  fileSizeBytes: number,
): Promise<ActionResult<PresignedUrlData>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: "Not authenticated." };

    const name = toAsciiUnderscore(`${metadata.firstName} ${metadata.lastName}`.trim()) || "unknown";
    const genderRaw = metadata.gender;
    const gender = genderRaw ? genderRaw.toLowerCase() : "unspecified";
    const age = metadata.age || "0";
    const custId = metadata.customerId || "no-customer";

    const keyPrefix = `virtual-profiles/${session.user.id}/${custId}`;
    const fileSlug = `${name}-${gender}-${age}`;

    const { uploadUrl, publicUrl } = await generatePresignedUploadUrl(
      keyPrefix,
      fileSlug,
      fileName,
      contentType,
      fileSizeBytes,
    );
    return { success: true, data: { uploadUrl, publicUrl } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate upload URL.",
    };
  }
}

/**
 * Spam test attachment upload.
 * Key structure: spam-test-attachments/{userId}/{uuid}-{safeName}.{ext}
 * No MIME type restriction; max 25MB.
 */
export async function getSpamTestAttachmentUploadUrlAction(
  fileName: string,
  contentType: string,
  fileSizeBytes: number,
): Promise<ActionResult<PresignedUrlData>> {
  try {
    const session = await auth();
    if (!session?.user?.id) return { success: false, error: "Not authenticated." };

    const keyPrefix = `spam-test-attachments/${session.user.id}`;
    const { uploadUrl, publicUrl } = await generateAttachmentPresignedUploadUrl(
      keyPrefix,
      fileName,
      contentType,
      fileSizeBytes,
    );
    return { success: true, data: { uploadUrl, publicUrl } };
  } catch (error) {
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to generate attachment upload URL.",
    };
  }
}
