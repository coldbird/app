/**
 * Tag Service Tests — User Flow Step E: Write Tags (Warmup Tags)
 *
 * Breaking Point Analysis:
 * - tag.repository: findAllTags, findTagById, findTagByLabel, createTag, updateTag, deleteTag
 * - sequencer.repository: findSequencerById
 * - lib/http: httpPost, httpPatch, httpDelete (Instantly API)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/tag.repository");
jest.mock("@/repositories/sequencer.repository");
jest.mock("@/lib/http");
jest.mock("@/lib/constants", () => ({
  INSTANTLY_BASE_URL: "https://api.instantly.ai/api/v2",
  instantlyAuthHeaders: jest.fn((key: string) => ({ headers: { Authorization: `Bearer ${key}` } })),
}));

import { listTags, addTag, editTag, removeTag } from "./tag.service";

const tagRepo = require("@/repositories/tag.repository") as {
  findAllTags: jest.Mock<any>;
  findTagById: jest.Mock<any>;
  findTagByLabel: jest.Mock<any>;
  createTag: jest.Mock<any>;
  updateTag: jest.Mock<any>;
  deleteTag: jest.Mock<any>;
};

const sequencerRepo = require("@/repositories/sequencer.repository") as {
  findSequencerById: jest.Mock<any>;
};

const http = require("@/lib/http") as {
  httpPost: jest.Mock<any>;
  httpPatch: jest.Mock<any>;
  httpDelete: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("TagService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Tags ─────────────────────────────────────────────────────────────

  describe("listTags", () => {
    it("should return all tags for user", async () => {
      const tags = [
        { id: "tag_1", label: "Warmup", userId: USER_ID },
        { id: "tag_2", label: "Cold", userId: USER_ID },
      ];
      tagRepo.findAllTags.mockResolvedValue(tags);

      const result = await listTags(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
    });

    it("should return empty array when no tags", async () => {
      tagRepo.findAllTags.mockResolvedValue([]);

      const result = await listTags(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  // ─── Add Tag ───────────────────────────────────────────────────────────────

  describe("addTag", () => {
    it("should create tag and sync to sequencer providers", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        apiKey: "api-key-123",
        type: "INSTANTLY",
        name: "My Sequencer",
      });
      http.httpPost.mockResolvedValue({ id: "provider_tag_1" });
      tagRepo.createTag.mockResolvedValue({});

      const result = await addTag(USER_ID, {
        label: "Warmup Tag",
        description: "Used for warmup emails",
        sequencerIds: ["seq_1"],
      });

      expect(result.success).toBe(true);
      expect(http.httpPost).toHaveBeenCalled();
      expect(tagRepo.createTag).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER_ID,
          label: "Warmup Tag",
          description: "Used for warmup emails",
        }),
      );
    });

    it("should fail if tag label already exists", async () => {
      tagRepo.findTagByLabel.mockResolvedValue({ id: "existing_tag" });

      const result = await addTag(USER_ID, {
        label: "Duplicate",
        sequencerIds: ["seq_1"],
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("already exists");
    });

    it("should fail if no provider syncs succeeded", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        apiKey: "api-key",
        type: "INSTANTLY",
        name: "Seq",
      });
      http.httpPost.mockResolvedValue(null);

      const result = await addTag(USER_ID, {
        label: "Failed Tag",
        sequencerIds: ["seq_1"],
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Failed to create tag");
    });

    it("should return partial success when some providers fail", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      sequencerRepo.findSequencerById
        .mockResolvedValueOnce({ id: "seq_1", apiKey: "k1", type: "INSTANTLY", name: "Seq1" })
        .mockResolvedValueOnce({ id: "seq_2", apiKey: "k2", type: "INSTANTLY", name: "Seq2" });
      http.httpPost
        .mockResolvedValueOnce({ id: "provider_tag_1" })
        .mockResolvedValueOnce(null);
      tagRepo.createTag.mockResolvedValue({});

      const result = await addTag(USER_ID, {
        label: "Partial Tag",
        sequencerIds: ["seq_1", "seq_2"],
      });

      expect(result.success).toBe(true);
      expect(result.error).toContain("failed on");
    });

    it("should handle sequencer not found gracefully", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      sequencerRepo.findSequencerById.mockResolvedValue(null);

      const result = await addTag(USER_ID, {
        label: "Tag",
        sequencerIds: ["nonexistent_seq"],
      });

      expect(result.success).toBe(false);
    });
  });

  // ─── Edit Tag ──────────────────────────────────────────────────────────────

  describe("editTag", () => {
    it("should update tag and sync to providers", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Old Label",
        providerIds: [{ sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" }],
      });
      tagRepo.findTagByLabel.mockResolvedValue(null);
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        apiKey: "k1",
        type: "INSTANTLY",
      });
      http.httpPatch.mockResolvedValue({});
      tagRepo.updateTag.mockResolvedValue(undefined);

      const result = await editTag("tag_1", USER_ID, { label: "New Label" });

      expect(result.success).toBe(true);
      expect(http.httpPatch).toHaveBeenCalled();
    });

    it("should fail if tag not found", async () => {
      tagRepo.findTagById.mockResolvedValue(null);

      const result = await editTag("nonexistent", USER_ID, { label: "X" });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Tag not found.");
    });

    it("should fail if new label already exists", async () => {
      tagRepo.findTagById.mockResolvedValue({ id: "tag_1", label: "Old" });
      tagRepo.findTagByLabel.mockResolvedValue({ id: "tag_2", label: "Taken" });

      const result = await editTag("tag_1", USER_ID, { label: "Taken" });

      expect(result.success).toBe(false);
      expect(result.error).toContain("already exists");
    });
  });

  // ─── Remove Tag ────────────────────────────────────────────────────────────

  describe("removeTag", () => {
    it("should delete tag and remove from providers", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Tag",
        providerIds: [{ sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" }],
      });
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        apiKey: "k1",
        type: "INSTANTLY",
      });
      http.httpDelete.mockResolvedValue({});
      tagRepo.deleteTag.mockResolvedValue(undefined);

      const result = await removeTag("tag_1", USER_ID);

      expect(result.success).toBe(true);
      expect(http.httpDelete).toHaveBeenCalled();
      expect(tagRepo.deleteTag).toHaveBeenCalledWith("tag_1");
    });

    it("should fail if tag not found", async () => {
      tagRepo.findTagById.mockResolvedValue(null);

      const result = await removeTag("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Tag not found.");
    });
  });
});
