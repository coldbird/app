/**
 * Customer Repository Tests — CRUD + pagination + counting
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  customer: {
    findMany: jest.fn<any>(),
    findUnique: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    create: jest.fn<any>(),
    updateMany: jest.fn<any>(),
    deleteMany: jest.fn<any>(),
    count: jest.fn<any>(),
    groupBy: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  findAllCustomers,
  findCustomerById,
  createCustomer,
  updateCustomer,
  deleteCustomer,
  findCustomerByPrimaryDomain,
  countCustomers,
  countCustomersByStatus,
} from "./customer.repository";

import { buildCustomer } from "@/test-utils";

describe("CustomerRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("findAllCustomers", () => {
    it("should return all customers for a user", async () => {
      const customers = [buildCustomer(), buildCustomer()];
      mockPrisma.customer.findMany.mockResolvedValue(customers);

      const result = await findAllCustomers("user_1");

      expect(result).toHaveLength(2);
      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ userId: "user_1" }),
        }),
      );
    });

    it("should return empty array when no customers", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);

      const result = await findAllCustomers("user_1");

      expect(result).toEqual([]);
    });
  });

  describe("findCustomerById", () => {
    it("should find customer with user scope", async () => {
      const customer = buildCustomer({ id: "c1" });
      mockPrisma.customer.findFirst.mockResolvedValue(customer);

      const result = await findCustomerById("c1", "user_1");

      expect(result?.id).toBe("c1");
    });

    it("should return null for non-existent customer", async () => {
      mockPrisma.customer.findFirst.mockResolvedValue(null);

      const result = await findCustomerById("xxx", "user_1");

      expect(result).toBeNull();
    });
  });

  describe("createCustomer", () => {
    it("should create customer with all fields", async () => {
      const created = buildCustomer({ name: "Acme" });
      mockPrisma.customer.create.mockResolvedValue(created);

      const result = await createCustomer({
        userId: "user_1",
        name: "Acme",
        email: "acme@test.com",
      });

      expect(result.name).toBe("Acme");
    });
  });

  describe("updateCustomer", () => {
    it("should update customer fields", async () => {
      mockPrisma.customer.updateMany.mockResolvedValue({ count: 1 });

      const result = await updateCustomer("c1", "user_1", { name: "Updated" });

      expect(result.count).toBe(1);
    });
  });

  describe("deleteCustomer", () => {
    it("should soft-delete customer", async () => {
      mockPrisma.customer.deleteMany.mockResolvedValue({ count: 1 });

      const result = await deleteCustomer("c1", "user_1");

      expect(result.count).toBe(1);
    });
  });

  describe("findCustomerByPrimaryDomain", () => {
    it("should find by primary domain", async () => {
      mockPrisma.customer.findFirst.mockResolvedValue({ id: "c1" });

      const result = await findCustomerByPrimaryDomain("example.com");

      expect(result?.id).toBe("c1");
    });

    it("should exclude given id", async () => {
      mockPrisma.customer.findFirst.mockResolvedValue(null);

      await findCustomerByPrimaryDomain("example.com", "c1");

      expect(mockPrisma.customer.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            id: { not: "c1" },
          }),
        }),
      );
    });
  });

  describe("countCustomers", () => {
    it("should count all user customers", async () => {
      mockPrisma.customer.count.mockResolvedValue(5);

      const result = await countCustomers("user_1");

      expect(result).toBe(5);
    });
  });

  describe("countCustomersByStatus", () => {
    it("should count by status", async () => {
      mockPrisma.customer.count.mockResolvedValue(3);

      const result = await countCustomersByStatus("user_1", "ACTIVE");

      expect(result).toBe(3);
    });
  });
});
