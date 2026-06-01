import {
  exportMailboxesAction,
  createMailboxExportPresetAction,
  deleteMailboxExportPresetAction,
  listMailboxExportPresetsAction,
} from "./mailbox-export.actions";

// ─── Mocks ──────────────────────────────────────────────────────────────

const mockUserId = "user-1";

jest.mock("@/lib/auth", () => ({
  auth: jest.fn().mockResolvedValue({ user: { id: "user-1" } }),
}));

jest.mock("@/services/mailbox-export.service", () => ({
  buildCsvBundle: jest.fn(),
  savePresetFromInline: jest.fn(),
  ExportCapExceededError: class ExportCapExceededError extends Error {
    count: number;
    constructor(count: number) {
      super(`Cap exceeded: ${count}`);
      this.count = count;
      this.name = "ExportCapExceededError";
    }
  },
}));

jest.mock("@/repositories/mailbox-export-preset.repository", () => ({
  listPresets: jest.fn(),
  updatePreset: jest.fn(),
  softDeletePreset: jest.fn(),
}));

import { buildCsvBundle, savePresetFromInline } from "@/services/mailbox-export.service";
import { listPresets, softDeletePreset } from "@/repositories/mailbox-export-preset.repository";

const mockBuildBundle = buildCsvBundle as jest.MockedFunction<typeof buildCsvBundle>;
const mockListPresets = listPresets as jest.MockedFunction<typeof listPresets>;
const mockSoftDelete = softDeletePreset as jest.MockedFunction<typeof softDeletePreset>;
const mockSavePreset = savePresetFromInline as jest.MockedFunction<typeof savePresetFromInline>;

// ─── Tests ──────────────────────────────────────────────────────────────

describe("mailbox-export.actions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("exportMailboxesAction", () => {
    it("returns validation error when neither presetId nor inlineConfig provided", async () => {
      const result = await exportMailboxesAction({});
      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });

    it("returns validation error when both presetId and inlineConfig provided", async () => {
      const result = await exportMailboxesAction({
        presetId: "some-id",
        inlineConfig: {
          columns: [{ header: "E", source: "field", field: "emailAddress" }],
        },
      });
      expect(result.success).toBe(false);
    });

    it("returns exported files on success with inlineConfig", async () => {
      mockBuildBundle.mockResolvedValue({
        files: [{ filename: "test.csv", content: "Email\r\ntest@t.com\r\n" }],
        totalRows: 1,
        presetName: "test",
      });

      const result = await exportMailboxesAction({
        inlineConfig: {
          columns: [{ header: "Email", source: "field", field: "emailAddress" }],
        },
      });

      expect(result.success).toBe(true);
      expect(result.data?.files).toHaveLength(1);
      expect(result.data?.totalRows).toBe(1);
      // Content should be base64 encoded
      const decoded = Buffer.from(result.data!.files[0].contentBase64, "base64").toString("utf-8");
      expect(decoded).toContain("test@t.com");
    });

    it("returns friendly error when export cap exceeded", async () => {
      const { ExportCapExceededError } = jest.requireMock("@/services/mailbox-export.service");
      mockBuildBundle.mockRejectedValue(new ExportCapExceededError(12000));

      const result = await exportMailboxesAction({
        inlineConfig: {
          columns: [{ header: "E", source: "field", field: "emailAddress" }],
        },
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("10,000");
      expect(result.error).toContain("12000");
    });
  });

  describe("createMailboxExportPresetAction", () => {
    it("returns validation error for empty name", async () => {
      const result = await createMailboxExportPresetAction({
        name: "",
        config: {
          columns: [{ header: "E", source: "field", field: "emailAddress" }],
        },
      });
      expect(result.success).toBe(false);
    });

    it("creates preset on valid input", async () => {
      mockSavePreset.mockResolvedValue({
        id: "p1",
        userId: mockUserId,
        name: "My Format",
        description: null,
        config: {},
        includeSystemMailboxes: false,
        lastUsedAt: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        deletedAt: null,
      } as ReturnType<typeof savePresetFromInline> extends Promise<infer T> ? T : never);

      const result = await createMailboxExportPresetAction({
        name: "My Format",
        config: {
          columns: [{ header: "Email", source: "field", field: "emailAddress" }],
        },
      });

      expect(result.success).toBe(true);
      expect(result.data?.name).toBe("My Format");
    });
  });

  describe("deleteMailboxExportPresetAction", () => {
    it("soft-deletes the preset", async () => {
      mockSoftDelete.mockResolvedValue(undefined);

      const result = await deleteMailboxExportPresetAction("p1");
      expect(result.success).toBe(true);
      expect(mockSoftDelete).toHaveBeenCalledWith("p1", mockUserId);
    });
  });

  describe("listMailboxExportPresetsAction", () => {
    it("returns presets list", async () => {
      mockListPresets.mockResolvedValue([
        {
          id: "p1",
          name: "Format A",
          description: null,
          columnCount: 5,
          includeSystemMailboxes: false,
          lastUsedAt: null,
          createdAt: new Date(),
        },
      ]);

      const result = await listMailboxExportPresetsAction();
      expect(result.success).toBe(true);
      expect(result.data?.presets).toHaveLength(1);
    });
  });
});
