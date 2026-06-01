import { prisma } from "@/lib/db";
import type { CreatePresetInput, UpdatePresetInput } from "@/lib/validators/mailbox-export";

// ─── Types ──────────────────────────────────────────────────────────────

export interface PresetSummary {
  readonly id: string;
  readonly name: string;
  readonly description: string | null;
  readonly columnCount: number;
  readonly includeSystemMailboxes: boolean;
  readonly lastUsedAt: Date | string | null;
  readonly createdAt: Date | string;
}

// ─── Shared filter ──────────────────────────────────────────────────────

const notDeleted = { deletedAt: null } as const;

// ─── Repository functions ───────────────────────────────────────────────

export async function createPreset(
  userId: string,
  input: CreatePresetInput,
) {
  return prisma.mailboxExportPreset.create({
    data: {
      userId,
      name: input.name,
      description: input.description,
      config: input.config as object,
      includeSystemMailboxes: input.includeSystemMailboxes,
    },
  });
}

export async function listPresets(userId: string): Promise<PresetSummary[]> {
  const presets = await prisma.mailboxExportPreset.findMany({
    where: { userId, ...notDeleted },
    orderBy: [
      { lastUsedAt: { sort: "desc", nulls: "last" } },
      { name: "asc" },
    ],
  });

  return presets.map((p) => {
    const config = p.config as { columns?: unknown[] };
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      columnCount: Array.isArray(config.columns) ? config.columns.length : 0,
      includeSystemMailboxes: p.includeSystemMailboxes,
      lastUsedAt: p.lastUsedAt,
      createdAt: p.createdAt,
    };
  });
}

export async function findPresetById(id: string, userId: string) {
  return prisma.mailboxExportPreset.findFirst({
    where: { id, userId, ...notDeleted },
  });
}

export async function updatePreset(
  id: string,
  userId: string,
  input: UpdatePresetInput,
) {
  return prisma.mailboxExportPreset.update({
    where: { id, userId, ...notDeleted },
    data: {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.description !== undefined ? { description: input.description } : {}),
      ...(input.config !== undefined ? { config: input.config as object } : {}),
      ...(input.includeSystemMailboxes !== undefined
        ? { includeSystemMailboxes: input.includeSystemMailboxes }
        : {}),
    },
  });
}

export async function softDeletePreset(id: string, userId: string): Promise<void> {
  await prisma.mailboxExportPreset.update({
    where: { id, userId, ...notDeleted },
    data: { deletedAt: new Date() },
  });
}

export async function touchPresetLastUsed(id: string): Promise<void> {
  await prisma.mailboxExportPreset.update({
    where: { id },
    data: { lastUsedAt: new Date() },
  });
}
