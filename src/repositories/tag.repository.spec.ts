/**
 * Tag Repository Tests — CRUD + tag lookup
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  tag: {
    findMany: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    create: jest.fn<any>(),
    update: jest.fn<any>(),
    delete: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllTags,
  findTagById,
  findTagByLabel,
  createTag,
  updateTag,
  deleteTag,
  findTagsByIds,
} from "./tag.repository";

describe("TagRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllTags", () => {
    it("should return all tags for user", async () => {
      mockPrisma.tag.findMany.mockResolvedValue([
        { id: "t1", label: "warmup", providerIds: ["p1"] },
      ]);

      const result = await findAllTags("user_1");

      expect(result).toHaveLength(1);
    });
  });

  describe("findTagById", () => {
    it("should find tag by id and userId", async () => {
      mockPrisma.tag.findFirst.mockResolvedValue({ id: "t1" });

      const result = await findTagById("t1", "user_1");

      expect(result?.id).toBe("t1");
    });
  });

  describe("findTagByLabel", () => {
    it("should find tag by label for uniqueness check", async () => {
      mockPrisma.tag.findFirst.mockResolvedValue({ id: "t1", label: "warmup" });

      const result = await findTagByLabel("warmup", "user_1");

      expect(result?.label).toBe("warmup");
    });

    it("should return null when not found", async () => {
      mockPrisma.tag.findFirst.mockResolvedValue(null);

      const result = await findTagByLabel("nope", "user_1");

      expect(result).toBeNull();
    });
  });

  describe("createTag", () => {
    it("should create tag with providerIds", async () => {
      mockPrisma.tag.create.mockResolvedValue({ id: "t2", label: "new-tag" });

      const result = await createTag({
        userId: "user_1",
        label: "new-tag",
        providerIds: ["pid1"],
      });

      expect(result.label).toBe("new-tag");
    });
  });

  describe("updateTag", () => {
    it("should update tag fields", async () => {
      mockPrisma.tag.update.mockResolvedValue({ id: "t1", label: "updated" });

      const result = await updateTag("t1", { label: "updated" });

      expect(result.label).toBe("updated");
    });
  });

  describe("deleteTag", () => {
    it("should delete tag", async () => {
      mockPrisma.tag.delete.mockResolvedValue({ id: "t1" });

      await deleteTag("t1");

      expect(mockPrisma.tag.delete).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: "t1" } }),
      );
    });
  });

  describe("findTagsByIds", () => {
    it("should bulk fetch tags by ids", async () => {
      mockPrisma.tag.findMany.mockResolvedValue([
        { id: "t1", label: "a", providerIds: [] },
        { id: "t2", label: "b", providerIds: [] },
      ]);

      const result = await findTagsByIds(["t1", "t2"]);

      expect(result).toHaveLength(2);
    });
  });
});
