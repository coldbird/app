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
  findCustomersPaginated,
  countCustomersByStatusGroup,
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

  describe("findCustomersPaginated", () => {
    it("should return paginated results with defaults", async () => {
      const items = [buildCustomer()];
      mockPrisma.customer.findMany.mockResolvedValue(items);
      mockPrisma.customer.count.mockResolvedValue(1);

      const result = await findCustomersPaginated({ userId: "user_1" });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
      expect(result.page).toBe(1);
      expect(result.pageSize).toBe(20);
      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { userId: "user_1" },
          skip: 0,
          take: 20,
        }),
      );
    });

    it("should paginate to page 2", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(25);

      const result = await findCustomersPaginated({ userId: "user_1", page: 2 });

      expect(result.page).toBe(2);
      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 20 }),
      );
    });

    it("should clamp page to 1 when given 0", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);

      const result = await findCustomersPaginated({ userId: "user_1", page: 0 });

      expect(result.page).toBe(1);
      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ skip: 0 }),
      );
    });

    it("should filter by statuses", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);

      await findCustomersPaginated({
        userId: "user_1",
        statuses: ["ACTIVE", "PAUSED"],
      });

      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            status: { in: ["ACTIVE", "PAUSED"] },
          }),
        }),
      );
    });

    it("should filter by search term", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);

      await findCustomersPaginated({
        userId: "user_1",
        search: "acme",
      });

      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: "acme", mode: "insensitive" } },
              { primaryDomain: { contains: "acme", mode: "insensitive" } },
              { email: { contains: "acme", mode: "insensitive" } },
            ],
          }),
        }),
      );
    });

    it("should combine statuses and search", async () => {
      mockPrisma.customer.findMany.mockResolvedValue([]);
      mockPrisma.customer.count.mockResolvedValue(0);

      await findCustomersPaginated({
        userId: "user_1",
        statuses: ["ACTIVE"],
        search: "test",
      });

      expect(mockPrisma.customer.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            userId: "user_1",
            status: { in: ["ACTIVE"] },
            OR: expect.any(Array),
          }),
        }),
      );
    });
  });

  describe("countCustomersByStatusGroup", () => {
    it("should return grouped counts", async () => {
      mockPrisma.customer.groupBy.mockResolvedValue([
        { status: "ACTIVE", _count: { status: 5 } },
        { status: "PAUSED", _count: { status: 2 } },
      ]);

      const result = await countCustomersByStatusGroup({ userId: "user_1" });

      expect(result).toEqual({ ACTIVE: 5, PAUSED: 2 });
      expect(mockPrisma.customer.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          by: ["status"],
          where: { userId: "user_1" },
        }),
      );
    });

    it("should return empty object when no groups", async () => {
      mockPrisma.customer.groupBy.mockResolvedValue([]);

      const result = await countCustomersByStatusGroup({ userId: "user_1" });

      expect(result).toEqual({});
    });

    it("should apply search filter", async () => {
      mockPrisma.customer.groupBy.mockResolvedValue([]);

      await countCustomersByStatusGroup({ userId: "user_1", search: "acme" });

      expect(mockPrisma.customer.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({
            OR: [
              { name: { contains: "acme", mode: "insensitive" } },
              { primaryDomain: { contains: "acme", mode: "insensitive" } },
              { email: { contains: "acme", mode: "insensitive" } },
            ],
          }),
        }),
      );
    });
  });
});
