/**
 * Domain Provider Actions Tests — Registrar management
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/domain-provider.service");

import {
  createDomainProviderAction,
  updateDomainProviderAction,
  deleteDomainProviderAction,
  revalidateDomainProviderAction,
} from "./domain-provider.actions";

import { mockSession } from "@/test-utils/action-helpers";

const dpService = require("@/services/domain-provider.service") as {
  addDomainProvider: jest.Mock<any>;
  editDomainProvider: jest.Mock<any>;
  removeDomainProvider: jest.Mock<any>;
  revalidateDomainProvider: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("DomainProviderActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("createDomainProviderAction", () => {
    it("should create domain provider with valid data", async () => {
      dpService.addDomainProvider.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("name", "My GoDaddy");
      formData.set("type", "GODADDY");
      formData.set("apiKey", "api-key-123");
      formData.set("apiSecret", "api-secret-456");

      const result = await createDomainProviderAction(INIT, formData);

      expect(result.success).toBe(true);
    });
  });

  describe("updateDomainProviderAction", () => {
    it("should update provider with valid data", async () => {
      dpService.editDomainProvider.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "dp_1");
      formData.set("name", "Updated Name");
      formData.set("apiKey", "new-api-key-123456");
      formData.set("apiSecret", "new-secret-123456");

      const result = await updateDomainProviderAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should pass undefined when optional fields are empty (|| undefined branch)", async () => {
      dpService.editDomainProvider.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "dp_1");
      // name, apiKey, apiSecret NOT set → null → || undefined

      const result = await updateDomainProviderAction(INIT, formData);

      expect(result.success).toBe(true);
      expect(dpService.editDomainProvider).toHaveBeenCalledWith(
        "dp_1",
        "user_1",
        expect.objectContaining({
          name: undefined,
          apiKey: undefined,
          apiSecret: undefined,
        }),
      );
    });
  });

  describe("deleteDomainProviderAction", () => {
    it("should delete provider", async () => {
      dpService.removeDomainProvider.mockResolvedValue({ success: true });

      const result = await deleteDomainProviderAction("dp_1");

      expect(result.success).toBe(true);
    });
  });

  describe("revalidateDomainProviderAction", () => {
    it("should revalidate provider credentials", async () => {
      dpService.revalidateDomainProvider.mockResolvedValue({ success: true });

      const result = await revalidateDomainProviderAction("dp_1");

      expect(result.success).toBe(true);
    });
  });
});
