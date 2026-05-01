/**
 * Tests for the admin connection re-check action.
 * Kept in a separate file from admin.actions.spec.ts to avoid touching its
 * large mock setup.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/admin-auth");
jest.mock("@/services/mailbox-connect.service");

const mockCookies = {
  get: jest.fn<any>((name: string) =>
    name === "admin_session" ? { value: "authenticated" } : undefined,
  ),
  set: jest.fn<any>(),
  delete: jest.fn<any>(),
};

jest.mock("next/headers", () => ({
  cookies: jest.fn<any>(() => mockCookies),
}));
jest.mock("next/cache", () => ({
  revalidatePath: jest.fn<any>(),
  revalidateTag: jest.fn<any>(),
}));

import { triggerMailboxConnectionCheckAction } from "./admin.actions";
import { revalidatePath } from "next/cache";

const connectService = require("@/services/mailbox-connect.service") as {
  dispatchSingleConnectionCheck: jest.Mock<any>;
};

const ORIGINAL_ENV = process.env;

describe("triggerMailboxConnectionCheckAction", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    process.env = { ...ORIGINAL_ENV, MAILBOX_CHECK_QUEUE_URL: "https://sqs/q" };
    mockCookies.get.mockImplementation((name: string) =>
      name === "admin_session" ? { value: "authenticated" } : undefined,
    );
  });

  afterAll(() => {
    process.env = ORIGINAL_ENV;
  });

  it("returns Unauthorized when admin session cookie is missing", async () => {
    mockCookies.get.mockReturnValue(undefined);

    const result = await triggerMailboxConnectionCheckAction("mbx1");

    expect(result).toEqual({ success: false, error: "Unauthorized." });
    expect(connectService.dispatchSingleConnectionCheck).not.toHaveBeenCalled();
  });

  it("returns error when mailboxId is empty", async () => {
    const result = await triggerMailboxConnectionCheckAction("");
    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toMatch(/required/i);
  });

  it("returns error when MAILBOX_CHECK_QUEUE_URL is not configured", async () => {
    delete process.env.MAILBOX_CHECK_QUEUE_URL;

    const result = await triggerMailboxConnectionCheckAction("mbx1");

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toMatch(/queue/i);
  });

  it("returns error when mailbox is not eligible (service returns dispatched: false)", async () => {
    connectService.dispatchSingleConnectionCheck.mockResolvedValue({
      dispatched: false,
      reason: "Mailbox not found.",
    });

    const result = await triggerMailboxConnectionCheckAction("mbx1");

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toBe("Mailbox not found.");
  });

  it("returns success and revalidates the admin mailbox page on dispatch", async () => {
    connectService.dispatchSingleConnectionCheck.mockResolvedValue({
      dispatched: true,
    });

    const result = await triggerMailboxConnectionCheckAction("mbx1");

    expect(result).toEqual({ success: true, data: { enqueued: true } });
    expect(connectService.dispatchSingleConnectionCheck).toHaveBeenCalledWith(
      "https://sqs/q",
      "mbx1",
    );
    expect(revalidatePath).toHaveBeenCalledWith("/admin/mailboxes/mbx1");
  });

  it("returns error message when service throws", async () => {
    connectService.dispatchSingleConnectionCheck.mockRejectedValue(
      new Error("SQS down"),
    );

    const result = await triggerMailboxConnectionCheckAction("mbx1");

    expect(result.success).toBe(false);
    if (!result.success) expect(result.error).toBe("SQS down");
  });
});
