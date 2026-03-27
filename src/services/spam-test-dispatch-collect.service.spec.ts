/**
 * Spam Test Service — Dispatch & Collect phase tests
 * Tests: dispatchScheduledSpamTests, collectScheduledSpamTestResults
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/spam-test.repository");
jest.mock("@/services/spam-test-api.service");
jest.mock("@/repositories/seed-email-mx.repository");
jest.mock("nodemailer");
jest.mock("@/lib/mail-server-config");

import {
  dispatchScheduledSpamTests,
  collectScheduledSpamTestResults,
} from "./spam-test.service";

const repo = require("@/repositories/spam-test.repository") as {
  findEnabledSpamTestConfigs: jest.Mock<any>;
  findActiveMailboxesForSpamTest: jest.Mock<any>;
  countTodaySpamTestsForMailbox: jest.Mock<any>;
  createSpamTest: jest.Mock<any>;
  updateSpamTest: jest.Mock<any>;
  saveSpamTestResults: jest.Mock<any>;
  findRunningSpamTestsOlderThan: jest.Mock<any>;
};

const seedMxRepo = require("@/repositories/seed-email-mx.repository") as {
  findSeedEmailMxByEmails: jest.Mock<any>;
};

const api = require("@/services/spam-test-api.service") as {
  fetchSpamResultsForMailbox: jest.Mock<any>;
  parsePlacementFromApi: jest.Mock<any>;
};

const nodemailer = require("nodemailer") as {
  createTransport: jest.Mock<any>;
};

const mailConfig = require("@/lib/mail-server-config") as {
  PROVIDER_MAIL_CONFIG: Record<string, { smtpHost: string; smtpPort: number }>;
  getMailPassword: jest.Mock<any>;
};

// ─── Fixtures ────────────────────────────────────────────────────────────────

const baseConfig = {
  id: "cfg_1",
  userId: "user_1",
  fromName: "Coldbirds",
  subjectLine: "Test Subject",
  bodyHtml: "<p>Test</p>",
  attachments: [],
  seedEmails: ["seed@gmail.com"],
  testsPerDay: 1,
};

const baseMailbox = {
  id: "mb_1",
  emailAddress: "sender@example.com",
  password: "pass",
  appPassword: null,
  smtpHost: "smtp.example.com",
  smtpPort: 587,
  smtpUsername: null,
  smtpPassword: "smtppass",
  provider: "CUSTOM",
  virtualProfile: { firstName: "John", lastName: "Doe" },
  oauthAccessToken: null,
  oauthRefreshToken: null,
  oauthTokenExpiresAt: null,
};

const mockSendMail = jest.fn<any>(async () => ({}));
const mockTransporterClose = jest.fn();

// ─── Setup ───────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();

  seedMxRepo.findSeedEmailMxByEmails.mockResolvedValue([]);

  nodemailer.createTransport.mockReturnValue({
    sendMail: mockSendMail,
    close: mockTransporterClose,
  });

  mailConfig.PROVIDER_MAIL_CONFIG = {
    CUSTOM: { smtpHost: "smtp.example.com", smtpPort: 587 },
  };
  mailConfig.getMailPassword.mockReturnValue("smtppass");

  api.parsePlacementFromApi.mockImplementation((p: string) =>
    p === "inbox" ? "INBOX" : p === "spam" ? "SPAM" : "OTHER",
  );
});

// ─── dispatchScheduledSpamTests ──────────────────────────────────────────────

describe("dispatchScheduledSpamTests", () => {
  it("dispatches eligible mailboxes and returns count", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([baseMailbox]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_1" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    const result = await dispatchScheduledSpamTests();

    expect(result.dispatched).toBe(1);
    expect(result.skipped).toBe(0);
    expect(repo.createSpamTest).toHaveBeenCalledWith({
      configId: "cfg_1",
      mailboxId: "mb_1",
    });
    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_1", {
      status: "RUNNING",
      runAt: expect.any(Date),
    });
    expect(mockSendMail).toHaveBeenCalledTimes(1);
  });

  it("skips mailboxes that have reached daily limit", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([baseMailbox]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(1); // already at limit

    const result = await dispatchScheduledSpamTests();

    expect(result.dispatched).toBe(0);
    expect(result.skipped).toBe(1);
    expect(repo.createSpamTest).not.toHaveBeenCalled();
  });

  it("marks test FAILED when SMTP send fails", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([baseMailbox]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_2" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockRejectedValue(new Error("Connection refused"));

    const result = await dispatchScheduledSpamTests();

    expect(result.dispatched).toBe(1);
    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_2", expect.objectContaining({
      status: "FAILED",
      error: "Connection refused",
    }));
  });

  it("returns zero when no configs are enabled", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([]);

    const result = await dispatchScheduledSpamTests();

    expect(result.dispatched).toBe(0);
    expect(result.skipped).toBe(0);
  });

  it("handles multiple configs across different users", async () => {
    const config2 = { ...baseConfig, id: "cfg_2", userId: "user_2" };
    const mailbox2 = { ...baseMailbox, id: "mb_2", emailAddress: "b@example.com" };

    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig, config2]);
    repo.findActiveMailboxesForSpamTest
      .mockResolvedValueOnce([baseMailbox])
      .mockResolvedValueOnce([mailbox2]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest
      .mockResolvedValueOnce({ id: "test_a" })
      .mockResolvedValueOnce({ id: "test_b" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    const result = await dispatchScheduledSpamTests();

    expect(result.dispatched).toBe(2);
    expect(result.skipped).toBe(0);
  });

  it("uses virtual profile name as fromName", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([
      { ...baseMailbox, virtualProfile: { firstName: "Alice", lastName: "Smith" } },
    ]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_vp" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    await dispatchScheduledSpamTests();

    const sendMailCall = mockSendMail.mock.calls[0][0] as { from: string };
    expect(sendMailCall.from).toContain("Alice Smith");
  });

  it("falls back to config.fromName when no virtual profile", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([
      { ...baseMailbox, virtualProfile: null },
    ]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_fb" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    await dispatchScheduledSpamTests();

    const sendMailCall = mockSendMail.mock.calls[0][0] as { from: string };
    expect(sendMailCall.from).toContain("Coldbirds");
  });

  it("normalizes auth username to lowercase when smtpUsername is absent", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([
      { ...baseMailbox, emailAddress: "Kunal@hypemi.website", smtpUsername: null },
    ]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_case_1" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    await dispatchScheduledSpamTests();

    const transportConfig = nodemailer.createTransport.mock.calls[0][0] as {
      auth: { user: string };
    };
    expect(transportConfig.auth.user).toBe("kunal@hypemi.website");
  });

  it("normalizes auth username to lowercase when smtpUsername is provided", async () => {
    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([
      { ...baseMailbox, smtpUsername: "Kunal@hypemi.website" },
    ]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_case_2" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    await dispatchScheduledSpamTests();

    const transportConfig = nodemailer.createTransport.mock.calls[0][0] as {
      auth: { user: string };
    };
    expect(transportConfig.auth.user).toBe("kunal@hypemi.website");
  });

  it("uses App Password for GSUITE even when smtpPassword is set", async () => {
    const gsuiteMailbox = {
      ...baseMailbox,
      provider: "GSUITE",
      password: "regularPass",
      appPassword: "app-pass-token",
      smtpPassword: "wrongSmtpPass",
      smtpHost: null,
      smtpPort: null,
    };
    mailConfig.PROVIDER_MAIL_CONFIG.GSUITE = { smtpHost: "smtp.gmail.com", smtpPort: 587 };
    mailConfig.getMailPassword.mockReturnValue("app-pass-token");

    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([gsuiteMailbox]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_gsuite" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    await dispatchScheduledSpamTests();

    const transportConfig = nodemailer.createTransport.mock.calls[0][0] as {
      auth: { user: string; pass: string };
    };
    expect(transportConfig.auth.pass).toBe("app-pass-token");
    expect(mailConfig.getMailPassword).toHaveBeenCalledWith("GSUITE", "regularPass", "app-pass-token");
  });

  it("falls back to smtpPassword when getMailPassword returns null", async () => {
    const customMailbox = {
      ...baseMailbox,
      provider: "CUSTOM_SMTP",
      password: null,
      appPassword: null,
      smtpPassword: "custom-smtp-pass",
    };
    mailConfig.getMailPassword.mockReturnValue(null);

    repo.findEnabledSpamTestConfigs.mockResolvedValue([baseConfig]);
    repo.findActiveMailboxesForSpamTest.mockResolvedValue([customMailbox]);
    repo.countTodaySpamTestsForMailbox.mockResolvedValue(0);
    repo.createSpamTest.mockResolvedValue({ id: "test_custom" });
    repo.updateSpamTest.mockResolvedValue({});
    mockSendMail.mockResolvedValue({});

    await dispatchScheduledSpamTests();

    const transportConfig = nodemailer.createTransport.mock.calls[0][0] as {
      auth: { user: string; pass: string };
    };
    expect(transportConfig.auth.pass).toBe("custom-smtp-pass");
  });
});

// ─── collectScheduledSpamTestResults ─────────────────────────────────────────

describe("collectScheduledSpamTestResults", () => {
  const runningTest = {
    id: "test_1",
    configId: "cfg_1",
    mailboxId: "mb_1",
    runAt: new Date(Date.now() - 200_000),
    mailbox: { emailAddress: "sender@example.com" },
  };

  const apiResponse = {
    sender: "sender@example.com",
    checkedAt: new Date().toISOString(),
    results: [
      {
        seedMailbox: "seed@gmail.com",
        placement: "inbox",
        rawFolder: "INBOX",
        latestEmailDate: new Date().toISOString(),
        error: null,
      },
    ],
  };

  it("collects results for RUNNING tests and marks them COMPLETED", async () => {
    repo.findRunningSpamTestsOlderThan.mockResolvedValue([runningTest]);
    api.fetchSpamResultsForMailbox.mockResolvedValue(apiResponse);
    repo.saveSpamTestResults.mockResolvedValue(undefined);
    repo.updateSpamTest.mockResolvedValue({});

    const result = await collectScheduledSpamTestResults();

    expect(result.collected).toBe(1);
    expect(result.failed).toBe(0);
    expect(repo.saveSpamTestResults).toHaveBeenCalledWith(
      "test_1",
      expect.arrayContaining([
        expect.objectContaining({ emailAddress: "seed@gmail.com", placement: "INBOX" }),
      ]),
    );
    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_1", expect.objectContaining({
      status: "COMPLETED",
      inboxCount: 1,
      totalCount: 1,
    }));
  });

  it("marks test FAILED when API returns null", async () => {
    repo.findRunningSpamTestsOlderThan.mockResolvedValue([runningTest]);
    api.fetchSpamResultsForMailbox.mockResolvedValue(null);
    repo.updateSpamTest.mockResolvedValue({});

    const result = await collectScheduledSpamTestResults();

    expect(result.collected).toBe(0);
    expect(result.failed).toBe(1);
    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_1", expect.objectContaining({
      status: "FAILED",
      error: "API returned no data during collect phase.",
    }));
  });

  it("increments failed count and marks test FAILED on unexpected error", async () => {
    repo.findRunningSpamTestsOlderThan.mockResolvedValue([runningTest]);
    api.fetchSpamResultsForMailbox.mockRejectedValue(new Error("Network error"));
    repo.updateSpamTest.mockResolvedValue({});

    const result = await collectScheduledSpamTestResults();

    expect(result.failed).toBe(1);
    expect(result.collected).toBe(0);
    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_1", expect.objectContaining({
      status: "FAILED",
      error: "Network error",
    }));
  });

  it("returns zero when no RUNNING tests are found", async () => {
    repo.findRunningSpamTestsOlderThan.mockResolvedValue([]);

    const result = await collectScheduledSpamTestResults();

    expect(result.collected).toBe(0);
    expect(result.failed).toBe(0);
    expect(api.fetchSpamResultsForMailbox).not.toHaveBeenCalled();
  });

  it("processes multiple tests and tracks collected/failed independently", async () => {
    const test2 = { ...runningTest, id: "test_2", mailbox: { emailAddress: "b@example.com" } };

    repo.findRunningSpamTestsOlderThan.mockResolvedValue([runningTest, test2]);
    api.fetchSpamResultsForMailbox
      .mockResolvedValueOnce(apiResponse)
      .mockResolvedValueOnce(null);
    repo.saveSpamTestResults.mockResolvedValue(undefined);
    repo.updateSpamTest.mockResolvedValue({});

    const result = await collectScheduledSpamTestResults();

    expect(result.collected).toBe(1);
    expect(result.failed).toBe(1);
  });

  it("filters out not_found results when saving", async () => {
    const apiResponseWithNotFound = {
      ...apiResponse,
      results: [
        { seedMailbox: "a@gmail.com", placement: "inbox", rawFolder: "INBOX", latestEmailDate: null, error: null },
        { seedMailbox: "b@outlook.com", placement: "not_found", rawFolder: null, latestEmailDate: null, error: null },
      ],
    };

    repo.findRunningSpamTestsOlderThan.mockResolvedValue([runningTest]);
    api.fetchSpamResultsForMailbox.mockResolvedValue(apiResponseWithNotFound);
    repo.saveSpamTestResults.mockResolvedValue(undefined);
    repo.updateSpamTest.mockResolvedValue({});

    await collectScheduledSpamTestResults();

    const savedResults = repo.saveSpamTestResults.mock.calls[0][1] as unknown[];
    expect(savedResults).toHaveLength(1);
    expect((savedResults[0] as { emailAddress: string }).emailAddress).toBe("a@gmail.com");
  });

  it("computes inboxRate correctly from mixed placements", async () => {
    const mixedResponse = {
      sender: "sender@example.com",
      checkedAt: new Date().toISOString(),
      results: [
        { seedMailbox: "a@gmail.com", placement: "inbox", rawFolder: null, latestEmailDate: null, error: null },
        { seedMailbox: "b@outlook.com", placement: "spam", rawFolder: null, latestEmailDate: null, error: null },
      ],
    };

    repo.findRunningSpamTestsOlderThan.mockResolvedValue([runningTest]);
    api.fetchSpamResultsForMailbox.mockResolvedValue(mixedResponse);
    repo.saveSpamTestResults.mockResolvedValue(undefined);
    repo.updateSpamTest.mockResolvedValue({});

    await collectScheduledSpamTestResults();

    expect(repo.updateSpamTest).toHaveBeenCalledWith("test_1", expect.objectContaining({
      inboxCount: 1,
      spamCount: 1,
      totalCount: 2,
      inboxRate: 0.5,
    }));
  });
});
