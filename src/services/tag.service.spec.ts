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

    it("should skip provider delete when sequencer not found", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Tag",
        providerIds: [{ sequencerId: "seq_missing", providerName: "INSTANTLY", providerTagId: "pt_1" }],
      });
      sequencerRepo.findSequencerById.mockResolvedValue(null);
      tagRepo.deleteTag.mockResolvedValue(undefined);

      const result = await removeTag("tag_1", USER_ID);

      expect(result.success).toBe(true);
      expect(http.httpDelete).not.toHaveBeenCalled();
    });

    it("should handle tag with null providerIds", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Tag",
        providerIds: null,
      });
      tagRepo.deleteTag.mockResolvedValue(undefined);

      const result = await removeTag("tag_1", USER_ID);

      expect(result.success).toBe(true);
      expect(http.httpDelete).not.toHaveBeenCalled();
    });
  });

  // ─── Branch coverage: editTag, removeTag edge cases ───────────────────────

  describe("editTag — branch coverage", () => {
    it("should skip label uniqueness check when label is unchanged", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Same",
        providerIds: [],
      });
      tagRepo.updateTag.mockResolvedValue(undefined);

      const result = await editTag("tag_1", USER_ID, { label: "Same" });

      expect(result.success).toBe(true);
      expect(tagRepo.findTagByLabel).not.toHaveBeenCalled();
    });

    it("should skip label uniqueness check when no label is provided", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Original",
        providerIds: [],
      });
      tagRepo.updateTag.mockResolvedValue(undefined);

      const result = await editTag("tag_1", USER_ID, { description: "Updated desc" });

      expect(result.success).toBe(true);
      expect(tagRepo.findTagByLabel).not.toHaveBeenCalled();
    });

    it("should skip provider sync when sequencer not found", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Tag",
        providerIds: [{ sequencerId: "seq_missing", providerName: "INSTANTLY", providerTagId: "pt_1" }],
      });
      tagRepo.findTagByLabel.mockResolvedValue(null);
      sequencerRepo.findSequencerById.mockResolvedValue(null);
      tagRepo.updateTag.mockResolvedValue(undefined);

      const result = await editTag("tag_1", USER_ID, { label: "New Label" });

      expect(result.success).toBe(true);
      expect(http.httpPatch).not.toHaveBeenCalled();
    });

    it("should handle tag with null providerIds", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Tag",
        providerIds: null,
      });
      tagRepo.findTagByLabel.mockResolvedValue(null);
      tagRepo.updateTag.mockResolvedValue(undefined);

      const result = await editTag("tag_1", USER_ID, { label: "Updated" });

      expect(result.success).toBe(true);
    });
  });

  // ─── addTag — additional branch coverage ────────────────────────

  describe("addTag — additional branch coverage", () => {
    it("should create tag with no sequencerIds (empty array)", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      tagRepo.createTag.mockResolvedValue({ id: "tag_new" });

      const result = await addTag(USER_ID, { label: "Empty", sequencerIds: [] });

      expect(result.success).toBe(true);
      // No provider sync needed when sequencerIds is empty
      expect(sequencerRepo.findSequencerById).not.toHaveBeenCalled();
      expect(http.httpPost).not.toHaveBeenCalled();
    });

    it("should use undefined description when not provided", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      tagRepo.createTag.mockResolvedValue({ id: "tag_new" });
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        name: "Seq 1",
        type: "INSTANTLY",
        apiKey: "key",
      });
      http.httpPost.mockResolvedValue({ success: true, data: { id: "pt_1" } });

      const result = await addTag(USER_ID, {
        label: "No desc",
        sequencerIds: ["seq_1"],
      });

      expect(result.success).toBe(true);
    });

    it("should record sequencer name in failures when sequencer exists but provider sync fails", async () => {
      tagRepo.findTagByLabel.mockResolvedValue(null);
      tagRepo.createTag.mockResolvedValue({ id: "tag_new" });
      sequencerRepo.findSequencerById
        .mockResolvedValueOnce({
          id: "seq_1",
          name: "Good Seq",
          type: "INSTANTLY",
          apiKey: "key1",
        })
        .mockResolvedValueOnce({
          id: "seq_2",
          name: "Bad Seq",
          type: "INSTANTLY",
          apiKey: "key2",
        });
      http.httpPost
        .mockResolvedValueOnce({ id: "pt_1" }) // first succeeds
        .mockResolvedValueOnce(null); // second fails

      const result = await addTag(USER_ID, {
        label: "Fail",
        description: "d",
        sequencerIds: ["seq_1", "seq_2"],
      });

      expect(result.success).toBe(true);
      expect(result.error).toContain("Bad Seq");
    });
  });

  // ─── editTag — additional branch coverage ────────────────────────

  describe("editTag — additional branch coverage", () => {
    it("should update both label and description", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Old",
        providerIds: JSON.stringify([
          { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" },
        ]),
      });
      tagRepo.findTagByLabel.mockResolvedValue(null);
      tagRepo.updateTag.mockResolvedValue(undefined);
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        name: "Seq",
        type: "INSTANTLY",
        apiKey: "key",
      });
      http.httpPatch.mockResolvedValue({ success: true });

      const result = await editTag("tag_1", USER_ID, {
        label: "New Label",
        description: "New Desc",
      });

      expect(result.success).toBe(true);
      expect(http.httpPatch).toHaveBeenCalled();
    });

    it("should coerce null description to empty string via ?? operator", async () => {
      tagRepo.findTagById.mockResolvedValue({
        id: "tag_1",
        label: "Old",
        providerIds: JSON.stringify([
          { sequencerId: "seq_1", providerName: "INSTANTLY", providerTagId: "pt_1" },
        ]),
      });
      tagRepo.findTagByLabel.mockResolvedValue(null);
      tagRepo.updateTag.mockResolvedValue(undefined);
      sequencerRepo.findSequencerById.mockResolvedValue({
        id: "seq_1",
        name: "Seq",
        type: "INSTANTLY",
        apiKey: "key",
      });
      http.httpPatch.mockResolvedValue({ success: true });

      const result = await editTag("tag_1", USER_ID, {
        description: null as unknown as string,
      });

      expect(result.success).toBe(true);
      expect(http.httpPatch).toHaveBeenCalledWith(
        expect.any(String),
        expect.objectContaining({ description: "" }),
        expect.anything(),
      );
    });
  });
});
