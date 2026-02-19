import { prisma } from "@/lib/db";
import type { Prisma } from "@/prisma/client";

// ─── Tag CRUD ───────────────────────────────────────────────────────────────

export async function findAllTags(userId: string) {
  return prisma.tag.findMany({
    where: { userId },
    orderBy: { createdAt: "desc" },
  });
}

export async function findTagById(id: string, userId: string) {
  return prisma.tag.findFirst({
    where: { id, userId },
  });
}

export async function findTagByLabel(label: string, userId: string) {
  return prisma.tag.findFirst({
    where: { label, userId },
  });
}

export async function createTag(data: {
  userId: string;
  label: string;
  description?: string;
  providerIds?: Prisma.InputJsonValue;
}) {
  return prisma.tag.create({ data });
}

export async function updateTag(
  id: string,
  data: {
    label?: string;
    description?: string | null;
    providerIds?: Prisma.InputJsonValue;
  },
) {
  return prisma.tag.update({ where: { id }, data });
}

export async function deleteTag(id: string) {
  return prisma.tag.delete({ where: { id } });
}

export async function findTagsByIds(ids: string[]) {
  return prisma.tag.findMany({
    where: { id: { in: ids } },
    select: { id: true, label: true, providerIds: true },
  });
}
