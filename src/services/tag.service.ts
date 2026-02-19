import type { ActionResult } from "@/types";
import type { Prisma } from "@/prisma/client";
import { httpPost, httpPatch, httpDelete } from "@/lib/http";
import { INSTANTLY_BASE_URL, instantlyAuthHeaders } from "@/lib/constants";
import {
  findAllTags,
  findTagById,
  findTagByLabel,
  createTag,
  updateTag,
  deleteTag,
} from "@/repositories/tag.repository";
import { findSequencerById } from "@/repositories/sequencer.repository";

// ─── Provider Response Types ────────────────────────────────────────────────

interface InstantlyTag {
  readonly id: string;
  readonly label: string;
  readonly description?: string;
  readonly organization_id?: string;
}

// ─── Provider ID shape stored in Tag.providerIds JSON ───────────────────────

interface TagProviderEntry {
  readonly sequencerId: string;
  readonly providerName: string;
  readonly providerTagId: string;
}

// ─── Service Layer ──────────────────────────────────────────────────────────

export async function listTags(userId: string): Promise<
  ActionResult<Awaited<ReturnType<typeof findAllTags>>>
> {
  const tags = await findAllTags(userId);
  return { success: true, data: tags };
}

export async function addTag(
  userId: string,
  data: { label: string; description?: string; sequencerIds: string[] },
): Promise<ActionResult> {
  // Check label uniqueness
  const existing = await findTagByLabel(data.label, userId);
  if (existing) {
    return { success: false, error: "A tag with this label already exists." };
  }

  // Sync to each selected sequencer
  const providerEntries: TagProviderEntry[] = [];
  const failures: string[] = [];

  for (const seqId of data.sequencerIds) {
    const sequencer = await findSequencerById(seqId, userId);
    if (!sequencer) {
      failures.push(seqId);
      continue;
    }

    const result = await httpPost<InstantlyTag>(
      `${INSTANTLY_BASE_URL}/custom-tags`,
      { label: data.label, description: data.description ?? undefined },
      instantlyAuthHeaders(sequencer.apiKey),
    );

    if (result) {
      providerEntries.push({
        sequencerId: seqId,
        providerName: sequencer.type,
        providerTagId: result.id,
      });
    } else {
      failures.push(sequencer.name);
    }
  }

  if (providerEntries.length === 0 && data.sequencerIds.length > 0) {
    return { success: false, error: "Failed to create tag on any provider." };
  }

  await createTag({
    userId,
    label: data.label,
    description: data.description,
    providerIds: providerEntries as unknown as Prisma.InputJsonValue,
  });

  if (failures.length > 0) {
    return {
      success: true,
      error: `Tag created but failed on: ${failures.join(", ")}`,
    };
  }

  return { success: true };
}

export async function editTag(
  id: string,
  userId: string,
  data: { label?: string; description?: string | null },
): Promise<ActionResult> {
  const existing = await findTagById(id, userId);
  if (!existing) return { success: false, error: "Tag not found." };

  // Check label uniqueness if changing
  if (data.label && data.label !== existing.label) {
    const duplicate = await findTagByLabel(data.label, userId);
    if (duplicate) {
      return { success: false, error: "A tag with this label already exists." };
    }
  }

  // Sync updates to providers
  const entries = (existing.providerIds ?? []) as unknown as TagProviderEntry[];
  for (const entry of entries) {
    const sequencer = await findSequencerById(entry.sequencerId, userId);
    if (!sequencer) continue;

    await httpPatch<InstantlyTag>(
      `${INSTANTLY_BASE_URL}/custom-tags/${entry.providerTagId}`,
      {
        ...(data.label !== undefined && { label: data.label }),
        ...(data.description !== undefined && { description: data.description ?? "" }),
      },
      instantlyAuthHeaders(sequencer.apiKey),
    );
  }

  await updateTag(id, data);
  return { success: true };
}

export async function removeTag(id: string, userId: string): Promise<ActionResult> {
  const existing = await findTagById(id, userId);
  if (!existing) return { success: false, error: "Tag not found." };

  // Delete from providers
  const entries = (existing.providerIds ?? []) as unknown as TagProviderEntry[];
  for (const entry of entries) {
    const sequencer = await findSequencerById(entry.sequencerId, userId);
    if (!sequencer) continue;

    await httpDelete<InstantlyTag>(
      `${INSTANTLY_BASE_URL}/custom-tags/${entry.providerTagId}`,
      instantlyAuthHeaders(sequencer.apiKey),
    );
  }

  await deleteTag(id);
  return { success: true };
}
