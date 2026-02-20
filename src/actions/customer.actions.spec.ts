/**
 * Customer Actions Tests — CRUD operations with auth + validation
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/customer.service");

import {
  listCustomersAction,
  getCustomerAction,
  createCustomerAction,
  updateCustomerAction,
  deleteCustomerAction,
} from "./customer.actions";

import { mockSession, mockNoSession } from "@/test-utils/action-helpers";
import { buildCustomer } from "@/test-utils";

const customerService = require("@/services/customer.service") as {
  listCustomers: jest.Mock<any>;
  getCustomer: jest.Mock<any>;
  addCustomer: jest.Mock<any>;
  editCustomer: jest.Mock<any>;
  removeCustomer: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("CustomerActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  // ─── List ──────────────────────────────────────────────────────────────────

  describe("listCustomersAction", () => {
    it("should return customer list when authenticated", async () => {
      customerService.listCustomers.mockResolvedValue({
        success: true,
        data: [buildCustomer()],
      });

      const result = await listCustomersAction();

      expect(result.success).toBe(true);
      expect(Array.isArray(result.data)).toBe(true);
    });

    it("should fail when not authenticated", async () => {
      mockNoSession();

      const result = await listCustomersAction();

      expect(result.success).toBe(false);
      expect(result.error).toContain("authenticated");
    });
  });

  // ─── Get ───────────────────────────────────────────────────────────────────

  describe("getCustomerAction", () => {
    it("should return customer by id", async () => {
      customerService.getCustomer.mockResolvedValue({
        success: true,
        data: buildCustomer({ id: "cust_1" }),
      });

      const result = await getCustomerAction("cust_1");

      expect(result.success).toBe(true);
    });
  });

  // ─── Create ────────────────────────────────────────────────────────────────

  describe("createCustomerAction", () => {
    it("should create customer with valid data", async () => {
      customerService.addCustomer.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("name", "Test Customer");
      formData.set("primaryDomain", "test.com");

      const result = await createCustomerAction(INIT, formData);

      expect(result.success).toBe(true);
    });

    it("should fail with empty name", async () => {
      const formData = new FormData();
      formData.set("name", "");
      formData.set("primaryDomain", "test.com");

      const result = await createCustomerAction(INIT, formData);

      expect(result.success).toBe(false);
    });
  });

  // ─── Update ────────────────────────────────────────────────────────────────

  describe("updateCustomerAction", () => {
    it("should update customer with valid data", async () => {
      customerService.editCustomer.mockResolvedValue({ success: true });

      const formData = new FormData();
      formData.set("id", "cust_1");
      formData.set("name", "Updated Name");
      formData.set("status", "ACTIVE");

      const result = await updateCustomerAction(INIT, formData);

      expect(result.success).toBe(true);
    });
  });

  // ─── Delete ────────────────────────────────────────────────────────────────

  describe("deleteCustomerAction", () => {
    it("should soft-delete customer", async () => {
      customerService.removeCustomer.mockResolvedValue({ success: true });

      const result = await deleteCustomerAction("cust_1");

      expect(result.success).toBe(true);
    });
  });
});
