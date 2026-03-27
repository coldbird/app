import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  mailbox: {
    findMany: jest.fn<any>(),
  },
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import { findUntestedMailboxesForToday } from "./spam-test.repository";

describe("findUntestedMailboxesForToday", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("should return untested mailboxes for user", async () => {
    const mailboxes = [
      { id: "mb_1", emailAddress: "a@example.com" },
      { id: "mb_2", emailAddress: "b@example.com" },
    ];
    mockPrisma.mailbox.findMany.mockResolvedValue(mailboxes);

    const result = await findUntestedMailboxesForToday("user_1");

    expect(result).toEqual(mailboxes);
    expect(mockPrisma.mailbox.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          deletedAt: null,
          status: { not: "DISABLED" },
          domain: { customer: { userId: "user_1" }, deletedAt: null },
          spamTests: {
            none: { scheduledAt: { gte: expect.any(Date) }, status: "COMPLETED" },
          },
        }),
        select: { id: true, emailAddress: true },
        orderBy: { emailAddress: "asc" },
      }),
    );
  });

  it("should return empty array when all mailboxes tested today", async () => {
    mockPrisma.mailbox.findMany.mockResolvedValue([]);

    const result = await findUntestedMailboxesForToday("user_1");

    expect(result).toEqual([]);
  });
});
