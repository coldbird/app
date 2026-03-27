/**
 * Spam Test Service — Manual poll tests
 * Tests: pollManualSpamTestResults finalPoll behaviour
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/spam-test.repository");
jest.mock("@/services/spam-test-api.service");
jest.mock("@/repositories/seed-email-mx.repository");

import { pollManualSpamTestResults } from "./spam-test.service";

const repo = require("@/repositories/spam-test.repository") as {
  updateSpamTest: jest.Mock<any>;
  saveSpamTestResults: jest.Mock<any>;
};

const api = require("@/services/spam-test-api.service") as {
  fetchSpamResultsForMailbox: jest.Mock<any>;
  parsePlacementFromApi: jest.Mock<any>;
};

const seedMxRepo = require("@/repositories/seed-email-mx.repository") as {
  findSeedEmailMxByEmails: jest.Mock<any>;
};

// ─── Fixtures ────────────────────────────────────────────────────────────────

const allResolved = {
  sender: "test@example.com",
  results: [
    { seedMailbox: "seed1@gmail.com", placement: "inbox", rawFolder: "INBOX", latestEmailDate: "2026-03-27T06:00:00Z", error: null },
    { seedMailbox: "seed2@gmail.com", placement: "spam", rawFolder: "[Gmail]/Spam", latestEmailDate: "2026-03-27T06:00:00Z", error: null },
  ],
  checkedAt: "2026-03-27T06:02:00Z",
};

const partialResults = {
  sender: "test@example.com",
  results: [
    { seedMailbox: "seed1@gmail.com", placement: "inbox", rawFolder: "INBOX", latestEmailDate: "2026-03-27T06:00:00Z", error: null },
    { seedMailbox: "seed2@gmail.com", placement: "not_found", rawFolder: null, latestEmailDate: null, error: null },
  ],
  checkedAt: "2026-03-27T06:02:00Z",
};

// ─── Tests ───────────────────────────────────────────────────────────────────

describe("pollManualSpamTestResults", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    seedMxRepo.findSeedEmailMxByEmails.mockResolvedValue([]);
    api.parsePlacementFromApi.mockImplementation((p: string) => {
      switch (p.toLowerCase()) {
        case "inbox": return "INBOX";
        case "spam": return "SPAM";
        default: return "OTHER";
      }
    });
    repo.saveSpamTestResults.mockResolvedValue(undefined);
    repo.updateSpamTest.mockResolvedValue(undefined);
  });

  it("should return RUNNING when API returns null and not final poll", async () => {
    api.fetchSpamResultsForMailbox.mockResolvedValue(null);

    const result = await pollManualSpamTestResults("test_1", "test@example.com", 2);

    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("RUNNING");
    expect(result.data?.received).toBe(0);
    expect(repo.saveSpamTestResults).not.toHaveBeenCalled();
  });

  it("should mark FAILED when API returns null on final poll", async () => {
    api.fetchSpamResultsForMailbox.mockResolvedValue(null);

    const result = await pollManualSpamTestResults("test_1", "test@example.com", 2, true);

    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("COMPLETED");
    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_1", expect.objectContaining({ status: "FAILED" }));
  });

  it("should return RUNNING when some seeds are not_found and not final poll", async () => {
    api.fetchSpamResultsForMailbox.mockResolvedValue(partialResults);

    const result = await pollManualSpamTestResults("test_1", "test@example.com", 2);

    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("RUNNING");
    expect(result.data?.received).toBe(1);
    expect(repo.saveSpamTestResults).not.toHaveBeenCalled();
  });

  it("should save partial results and complete on final poll with not_found seeds", async () => {
    api.fetchSpamResultsForMailbox.mockResolvedValue(partialResults);

    const result = await pollManualSpamTestResults("test_1", "test@example.com", 2, true);

    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("COMPLETED");
    expect(repo.saveSpamTestResults).toHaveBeenCalledWith(
      "test_1",
      expect.arrayContaining([
        expect.objectContaining({ emailAddress: "seed1@gmail.com", placement: "INBOX" }),
        expect.objectContaining({ emailAddress: "seed2@gmail.com", placement: "OTHER" }),
      ]),
    );
    expect(repo.updateSpamTest).toHaveBeenCalledWith(
      "test_1",
      expect.objectContaining({
        status: "COMPLETED",
        totalCount: 2,
        inboxCount: 1,
      }),
    );
  });

  it("should save all results when fully resolved regardless of finalPoll", async () => {
    api.fetchSpamResultsForMailbox.mockResolvedValue(allResolved);

    const result = await pollManualSpamTestResults("test_1", "test@example.com", 2, false);

    expect(result.success).toBe(true);
    expect(result.data?.status).toBe("COMPLETED");
    expect(repo.saveSpamTestResults).toHaveBeenCalled();
    expect(result.data?.inboxRate).toBe(0.5);
  });
});
