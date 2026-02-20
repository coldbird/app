/**
 * Customer Service Tests — User Flow Step F: Onboard a Customer
 *
 * Breaking Point Analysis:
 * - customer.repository: findAllCustomers, findCustomerById, findCustomerByPrimaryDomain, createCustomer, updateCustomer, deleteCustomer
 * - Multi-tenancy: all operations scoped to userId
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/customer.repository");

import {
  listCustomers,
  getCustomer,
  addCustomer,
  editCustomer,
  removeCustomer,
} from "./customer.service";

import { buildCustomer } from "@/test-utils";

const customerRepo = require("@/repositories/customer.repository") as {
  findAllCustomers: jest.Mock<any>;
  findCustomerById: jest.Mock<any>;
  findCustomerByPrimaryDomain: jest.Mock<any>;
  createCustomer: jest.Mock<any>;
  updateCustomer: jest.Mock<any>;
  deleteCustomer: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("CustomerService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  // ─── List Customers ────────────────────────────────────────────────────────

  describe("listCustomers", () => {
    it("should return all customers for user", async () => {
      const customers = [buildCustomer(), buildCustomer({ name: "Customer 2" })];
      customerRepo.findAllCustomers.mockResolvedValue(customers);

      const result = await listCustomers(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(2);
      expect(customerRepo.findAllCustomers).toHaveBeenCalledWith(USER_ID);
    });

    it("should return empty array when no customers exist", async () => {
      customerRepo.findAllCustomers.mockResolvedValue([]);

      const result = await listCustomers(USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toHaveLength(0);
    });
  });

  // ─── Get Customer ──────────────────────────────────────────────────────────

  describe("getCustomer", () => {
    it("should return customer by id", async () => {
      const customer = buildCustomer({ id: "cust_1" });
      customerRepo.findCustomerById.mockResolvedValue(customer);

      const result = await getCustomer("cust_1", USER_ID);

      expect(result.success).toBe(true);
      expect(result.data).toEqual(customer);
    });

    it("should fail if customer not found", async () => {
      customerRepo.findCustomerById.mockResolvedValue(null);

      const result = await getCustomer("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Customer not found.");
    });
  });

  // ─── Add Customer ──────────────────────────────────────────────────────────

  describe("addCustomer", () => {
    it("should create a customer with valid data", async () => {
      customerRepo.findCustomerByPrimaryDomain.mockResolvedValue(null);
      customerRepo.createCustomer.mockResolvedValue(buildCustomer());

      const result = await addCustomer(USER_ID, {
        name: "New Customer",
        email: "customer@example.com",
        primaryDomain: "example.com",
      });

      expect(result.success).toBe(true);
      expect(customerRepo.createCustomer).toHaveBeenCalledWith(
        expect.objectContaining({
          userId: USER_ID,
          name: "New Customer",
          email: "customer@example.com",
          primaryDomain: "example.com",
        }),
      );
    });

    it("should create customer without optional fields", async () => {
      customerRepo.createCustomer.mockResolvedValue(buildCustomer());

      const result = await addCustomer(USER_ID, { name: "Minimal Customer" });

      expect(result.success).toBe(true);
    });

    it("should fail if primary domain is already taken", async () => {
      customerRepo.findCustomerByPrimaryDomain.mockResolvedValue(buildCustomer());

      const result = await addCustomer(USER_ID, {
        name: "New Customer",
        primaryDomain: "taken.com",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("primary domain already exists");
    });
  });

  // ─── Edit Customer ─────────────────────────────────────────────────────────

  describe("editCustomer", () => {
    it("should update customer with valid data", async () => {
      customerRepo.findCustomerById.mockResolvedValue(buildCustomer({ id: "cust_1" }));
      customerRepo.findCustomerByPrimaryDomain.mockResolvedValue(null);
      customerRepo.updateCustomer.mockResolvedValue(undefined);

      const result = await editCustomer("cust_1", USER_ID, {
        name: "Updated Name",
        primaryDomain: "newdomain.com",
      });

      expect(result.success).toBe(true);
      expect(customerRepo.updateCustomer).toHaveBeenCalled();
    });

    it("should fail if customer not found", async () => {
      customerRepo.findCustomerById.mockResolvedValue(null);

      const result = await editCustomer("nonexistent", USER_ID, { name: "X" });

      expect(result.success).toBe(false);
      expect(result.error).toBe("Customer not found.");
    });

    it("should fail if updating to a taken primary domain", async () => {
      customerRepo.findCustomerById.mockResolvedValue(buildCustomer({ id: "cust_1" }));
      customerRepo.findCustomerByPrimaryDomain.mockResolvedValue(buildCustomer({ id: "cust_2" }));

      const result = await editCustomer("cust_1", USER_ID, {
        primaryDomain: "taken.com",
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("primary domain already exists");
    });

    it("should allow updating status", async () => {
      customerRepo.findCustomerById.mockResolvedValue(buildCustomer({ id: "cust_1" }));
      customerRepo.updateCustomer.mockResolvedValue(undefined);

      const result = await editCustomer("cust_1", USER_ID, { status: "INACTIVE" });

      expect(result.success).toBe(true);
    });
  });

  // ─── Remove Customer ───────────────────────────────────────────────────────

  describe("removeCustomer", () => {
    it("should delete existing customer", async () => {
      customerRepo.findCustomerById.mockResolvedValue(buildCustomer({ id: "cust_1" }));
      customerRepo.deleteCustomer.mockResolvedValue(undefined);

      const result = await removeCustomer("cust_1", USER_ID);

      expect(result.success).toBe(true);
      expect(customerRepo.deleteCustomer).toHaveBeenCalledWith("cust_1", USER_ID);
    });

    it("should fail if customer not found", async () => {
      customerRepo.findCustomerById.mockResolvedValue(null);

      const result = await removeCustomer("nonexistent", USER_ID);

      expect(result.success).toBe(false);
      expect(result.error).toBe("Customer not found.");
    });
  });
});
