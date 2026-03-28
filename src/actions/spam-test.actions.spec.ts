import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/repositories/spam-test.repository");

import { getUntestedMailboxesAction } from "./spam-test.actions";
import { mockSession } from "@/test-utils/action-helpers";

const spamTestRepo = require("@/repositories/spam-test.repository") as {
  findUntestedMailboxesForToday: jest.Mock<any>;
};

describe("getUntestedMailboxesAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  it("should return untested mailboxes", async () => {
    const mailboxes = [
      { id: "mb_1", emailAddress: "a@example.com" },
      { id: "mb_2", emailAddress: "b@example.com" },
    ];
    spamTestRepo.findUntestedMailboxesForToday.mockResolvedValue(mailboxes);

    const result = await getUntestedMailboxesAction();

    expect(result).toEqual({ success: true, data: mailboxes });
    expect(spamTestRepo.findUntestedMailboxesForToday).toHaveBeenCalledWith("user_1");
  });

  it("should return empty array when no untested mailboxes", async () => {
    spamTestRepo.findUntestedMailboxesForToday.mockResolvedValue([]);

    const result = await getUntestedMailboxesAction();

    expect(result).toEqual({ success: true, data: [] });
  });

  it("should fail when not authenticated", async () => {
    const authModule = require("@/lib/auth") as { auth: jest.Mock<any> };
    authModule.auth.mockResolvedValue(null);

    const result = await getUntestedMailboxesAction();

    expect(result.success).toBe(false);
  });
});
