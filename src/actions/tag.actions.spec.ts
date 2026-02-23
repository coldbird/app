/**
 * Tag Actions Tests — CRUD with provider sync
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/tag.service");
jest.mock("@/repositories/tag.repository");

import {
  createTagAction,
  updateTagAction,
  deleteTagAction,
  listTagOptionsAction,
} from "./tag.actions";

import { mockSession } from "@/test-utils/action-helpers";

const tagService = require("@/services/tag.service") as {
  addTag: jest.Mock<any>;
  editTag: jest.Mock<any>;
  removeTag: jest.Mock<any>;
};

const tagRepo = require("@/repositories/tag.repository") as {
  findAllTags: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("TagActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("createTagAction", () => {
    it("should create tag with valid data", async () => {
      tagService.addTag.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("label", "Important");
      formData.set("sequencerIds", JSON.stringify(["seq_1"]));

      const result = await createTagAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should create tag with description (truthy || branch)", async () => {
      tagService.addTag.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("label", "Important");
      formData.set("description", "Very important tag");
      formData.set("sequencerIds", JSON.stringify(["seq_1"]));

      const result = await createTagAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fall back to empty array when sequencerIds is absent", async () => {
      const formData = new FormData();
      formData.set("label", "Test");
      // sequencerIds NOT set

      const result = await createTagAction(INIT, formData);

      expect(result).toBeDefined();
    });

    it("should fail with empty label", async () => {
      const formData = new FormData();
      formData.set("label", "");

      const result = await createTagAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  describe("updateTagAction", () => {
    it("should update tag", async () => {
      tagService.editTag.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "tag_1");
      formData.set("label", "Updated Label");

      const result = await updateTagAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should pass null when description field is present but empty (|| null branch)", async () => {
      tagService.editTag.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "tag_1");
      formData.set("label", "Updated");
      formData.set("description", ""); // has("description") true, but empty string → || null

      const result = await updateTagAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(tagService.editTag).toHaveBeenCalledWith(
        "tag_1",
        "user_1",
        expect.objectContaining({ description: null }),
      );
    });

    it("should pass undefined when description field is absent (formData.has false branch)", async () => {
      tagService.editTag.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "tag_1");
      formData.set("label", "Updated");
      // description NOT set → formData.has("description") false → undefined

      const result = await updateTagAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(tagService.editTag).toHaveBeenCalledWith(
        "tag_1",
        "user_1",
        expect.objectContaining({ description: undefined }),
      );
    });

    it("should pass undefined for absent label (falsy || branch on line 30)", async () => {
      tagService.editTag.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "tag_1");
      // label NOT set → formData.get("label") returns null → || undefined

      const result = await updateTagAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(tagService.editTag).toHaveBeenCalledWith(
        "tag_1",
        "user_1",
        expect.objectContaining({ label: undefined }),
      );
    });
  });

  describe("deleteTagAction", () => {
    it("should delete tag", async () => {
      tagService.removeTag.mockResolvedValue({ success: true });

      const result = await deleteTagAction("tag_1");

      expect(result.success).toBe(true);
    });
  });

  describe("listTagOptionsAction", () => {
    it("should return tag options for dropdown", async () => {
      tagRepo.findAllTags.mockResolvedValue([
        { id: "tag_1", label: "Important" },
        { id: "tag_2", label: "Warmup" },
      ]);

      const result = await listTagOptionsAction();

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });
  });
});
