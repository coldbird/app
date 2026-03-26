import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { ImapFlow } from "imapflow";

// ─── Warmup classifier mock ────────────────────────────────────────────────

const mockIsWarmupEmail = jest.fn<any>().mockReturnValue(false);
const mockParseClassificationHeaders = jest.fn<any>().mockReturnValue({});
jest.mock("@/services/warmup-classifier.service", () => ({
  isWarmupEmail: mockIsWarmupEmail,
  parseClassificationHeaders: mockParseClassificationHeaders,
  WARMUP_CLASSIFICATION_HEADERS: ["x-warmup"],
}));

import { listFolders, fetchEmails } from "@/services/imap.service";

// ─── Helpers ────────────────────────────────────────────────────────────────

const config = {
  host: "imap.example.com",
  port: 993,
  secure: true,
  user: "test@example.com",
  pass: "password",
};

function mockImapClient(overrides: Record<string, unknown> = {}) {
  const client: Record<string, unknown> = {
    connect: jest.fn<any>().mockResolvedValue(undefined),
    logout: jest.fn<any>().mockResolvedValue(undefined),
    on: jest.fn<any>(),
    list: jest.fn<any>().mockResolvedValue([]),
    status: jest.fn<any>().mockResolvedValue({ messages: 0, unseen: 0 }),
    getMailboxLock: jest
      .fn<any>()
      .mockResolvedValue({ release: jest.fn<any>() }),
    fetch: jest.fn<any>(),
    search: jest.fn<any>().mockResolvedValue([]),
    mailbox: { exists: 0 },
    ...overrides,
  };
  (ImapFlow as unknown as jest.Mock<any>).mockImplementation(() => client);
  return client;
}

/** Create an async iterable from an array of messages. */
function asyncIterableOf<T>(items: T[]) {
  return {
    [Symbol.asyncIterator]: () => {
      let i = 0;
      return {
        next: () =>
          i < items.length
            ? Promise.resolve({ done: false as const, value: items[i++] })
            : Promise.resolve({ done: true as const, value: undefined }),
      };
    },
  };
}

function makeFetchMessage(overrides: Record<string, unknown> = {}) {
  return {
    uid: 1,
    envelope: {
      date: new Date("2026-02-20T10:00:00Z"),
      subject: "Test Subject",
      from: [{ name: "Alice", address: "alice@example.com" }],
      to: [{ name: "Bob", address: "bob@example.com" }],
      messageId: "<msg1@example.com>",
      inReplyTo: undefined,
    },
    flags: new Set(["\\Seen"]),
    headers: Buffer.from("message-id: <msg1@example.com>\r\n"),
    ...overrides,
  };
}

// ─── Tests ──────────────────────────────────────────────────────────────────

beforeEach(() => {
  jest.clearAllMocks();
});

// ── listFolders ─────────────────────────────────────────────────────────────

describe("listFolders", () => {
  it("uses accessToken auth when config has accessToken (OAuth2 branch)", async () => {
    const oauthConfig = { ...config, pass: undefined, accessToken: "oauth-token" };
    const client = mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "INBOX", path: "INBOX", specialUse: "\\Inbox", flags: new Set() },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: 0, unseen: 0 }),
    });
    const folders = await listFolders(oauthConfig);
    expect(folders).toHaveLength(1);
    expect(client.connect).toHaveBeenCalled();
  });

  it("returns folders with message and unseen counts", async () => {
    const client = mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "INBOX", path: "INBOX", specialUse: "\\Inbox", flags: new Set() },
        { name: "Sent", path: "Sent", specialUse: "\\Sent", flags: new Set() },
      ]),
      status: jest
        .fn<any>()
        .mockResolvedValueOnce({ messages: 42, unseen: 5 })
        .mockResolvedValueOnce({ messages: 10, unseen: 0 }),
    });

    const folders = await listFolders(config);

    expect(folders).toHaveLength(2);
    expect(folders[0]).toEqual({
      name: "INBOX",
      path: "INBOX",
      specialUse: "\\Inbox",
      messageCount: 42,
      unseenCount: 5,
    });
    expect(folders[1]).toEqual({
      name: "Sent",
      path: "Sent",
      specialUse: "\\Sent",
      messageCount: 10,
      unseenCount: 0,
    });
    expect(client.connect).toHaveBeenCalledTimes(1);
    expect(client.logout).toHaveBeenCalledTimes(1);
  });

  it("skips folders with \\Noselect flag", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        {
          name: "[Gmail]",
          path: "[Gmail]",
          specialUse: undefined,
          flags: new Set(["\\Noselect"]),
        },
        {
          name: "INBOX",
          path: "INBOX",
          specialUse: "\\Inbox",
          flags: new Set(),
        },
      ]),
      status: jest
        .fn<any>()
        .mockResolvedValue({ messages: 3, unseen: 1 }),
    });

    const folders = await listFolders(config);

    expect(folders).toHaveLength(1);
    expect(folders[0]!.name).toBe("INBOX");
  });

  it("handles status error gracefully with zero counts", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "Archive", path: "Archive", flags: new Set() },
      ]),
      status: jest
        .fn<any>()
        .mockRejectedValue(new Error("STATUS not supported")),
    });

    const folders = await listFolders(config);

    expect(folders).toHaveLength(1);
    expect(folders[0]).toEqual({
      name: "Archive",
      path: "Archive",
      specialUse: undefined,
      messageCount: 0,
      unseenCount: 0,
    });
  });

  it("returns empty array for empty mailbox list", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([]),
    });

    const folders = await listFolders(config);

    expect(folders).toEqual([]);
  });

  it("sets specialUse to undefined when absent", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "Custom", path: "Custom", flags: new Set() },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: 1, unseen: 0 }),
    });

    const folders = await listFolders(config);

    expect(folders[0]!.specialUse).toBeUndefined();
  });
});

// ── fetchEmails ─────────────────────────────────────────────────────────────

describe("fetchEmails", () => {
  it("returns emails sorted by date descending", async () => {
    const msg1 = makeFetchMessage({
      uid: 1,
      envelope: {
        date: new Date("2026-02-18T09:00:00Z"),
        subject: "Older",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<older@x.com>",
      },
      headers: Buffer.from("message-id: <older@x.com>\r\n"),
    });
    const msg2 = makeFetchMessage({
      uid: 2,
      envelope: {
        date: new Date("2026-02-20T12:00:00Z"),
        subject: "Newer",
        from: [{ name: "C", address: "c@x.com" }],
        to: [{ name: "D", address: "d@x.com" }],
        messageId: "<newer@x.com>",
      },
      headers: Buffer.from("message-id: <newer@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 5 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg1, msg2])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result.emails).toHaveLength(2);
    expect(result.emails[0]!.subject).toBe("Newer");
    expect(result.emails[1]!.subject).toBe("Older");
    expect(result.total).toBe(5);
  });

  it("calculates correct sequence range for pagination", async () => {
    const client = mockImapClient({
      mailbox: { exists: 25 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([])),
    });

    await fetchEmails(config, "INBOX", 2, 10);

    // page=2, pageSize=10, total=25 → end = 25 - 10 = 15, start = max(1, 15 - 9) = 6
    expect(client.fetch).toHaveBeenCalledWith(
      "6:15",
      expect.objectContaining({ envelope: true, flags: true }),
    );
  });

  it("returns empty array for empty folder", async () => {
    mockImapClient({
      mailbox: { exists: 0 },
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result).toEqual({ emails: [], total: 0 });
  });

  it("returns empty when page exceeds total messages", async () => {
    mockImapClient({
      mailbox: { exists: 5 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([])),
    });

    // page=2, pageSize=10, total=5 → end = 5 - 10 = -5 → empty
    const result = await fetchEmails(config, "INBOX", 2, 10);

    expect(result).toEqual({ emails: [], total: 5 });
  });

  it("releases mailbox lock even on error", async () => {
    const releaseFn = jest.fn<any>();
    const client = mockImapClient({
      mailbox: { exists: 5 },
      getMailboxLock: jest.fn<any>().mockResolvedValue({ release: releaseFn }),
      fetch: jest.fn<any>().mockImplementation(() => {
        throw new Error("Fetch failed");
      }),
    });

    await expect(fetchEmails(config, "INBOX", 1, 10)).rejects.toThrow(
      "Fetch failed",
    );
    expect(releaseFn).toHaveBeenCalledTimes(1);
    expect(client.logout).toHaveBeenCalledTimes(1);
  });

  it("maps envelope fields to EmailHeader correctly", async () => {
    const msg = makeFetchMessage({
      uid: 42,
      envelope: {
        date: new Date("2026-02-19T15:30:00Z"),
        subject: "Hello World",
        from: [{ name: "Sender", address: "sender@test.com" }],
        to: [
          { name: "Recip", address: "recip@test.com" },
          { name: "CC", address: "cc@test.com" },
        ],
        messageId: "<hello@test.com>",
        inReplyTo: "<prev@test.com>",
      },
      flags: new Set(["\\Seen", "\\Flagged"]),
      headers: Buffer.from(
        "message-id: <hello@test.com>\r\nreferences: <ref1@test.com>\r\n",
      ),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.uid).toBe(42);
    expect(email.messageId).toBe("<hello@test.com>");
    expect(email.subject).toBe("Hello World");
    expect(email.from).toEqual({ name: "Sender", address: "sender@test.com" });
    expect(email.to).toEqual([
      { name: "Recip", address: "recip@test.com" },
      { name: "CC", address: "cc@test.com" },
    ]);
    expect(email.date).toBe("2026-02-19T15:30:00.000Z");
    expect(email.flags).toEqual(["\\Seen", "\\Flagged"]);
    expect(email.isRead).toBe(true);
    expect(email.inReplyTo).toBe("<prev@test.com>");
    expect(email.references).toBe("<ref1@test.com>");
    expect(email.isWarmup).toBe(false);
  });

  it("classifies warmup emails when warmupConfig is provided", async () => {
    mockIsWarmupEmail.mockReturnValue(true);
    const msg = makeFetchMessage();

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const warmupConfig = { userDomains: ["example.com"] };
    const result = await fetchEmails(config, "INBOX", 1, 10, warmupConfig);

    expect(mockParseClassificationHeaders).toHaveBeenCalled();
    expect(mockIsWarmupEmail).toHaveBeenCalled();
    expect(result.emails[0]!.isWarmup).toBe(true);
  });

  it("does not classify warmup when warmupConfig is absent", async () => {
    const msg = makeFetchMessage();

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(mockIsWarmupEmail).not.toHaveBeenCalled();
    expect(result.emails[0]!.isWarmup).toBe(false);
  });

  it("filters out warmup emails when hideWarmup is true", async () => {
    // First call marks as warmup, second does not
    mockIsWarmupEmail
      .mockReturnValueOnce(true)
      .mockReturnValueOnce(false);

    const warmupMsg = makeFetchMessage({
      uid: 1,
      envelope: {
        date: new Date("2026-02-20T08:00:00Z"),
        subject: "Warmup",
        from: [{ name: "W", address: "w@warmup.com" }],
        to: [{ name: "U", address: "u@example.com" }],
        messageId: "<w1@warmup.com>",
      },
      headers: Buffer.from("message-id: <w1@warmup.com>\r\n"),
    });
    const realMsg = makeFetchMessage({
      uid: 2,
      envelope: {
        date: new Date("2026-02-20T09:00:00Z"),
        subject: "Real Email",
        from: [{ name: "R", address: "r@real.com" }],
        to: [{ name: "U", address: "u@example.com" }],
        messageId: "<r1@real.com>",
      },
      headers: Buffer.from("message-id: <r1@real.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 2 },
      fetch: jest
        .fn<any>()
        .mockReturnValue(asyncIterableOf([warmupMsg, realMsg])),
    });

    const warmupConfig = { userDomains: ["example.com"] };
    const result = await fetchEmails(
      config,
      "INBOX",
      1,
      10,
      warmupConfig,
      true,
    );

    expect(result.emails).toHaveLength(1);
    expect(result.emails[0]!.subject).toBe("Real Email");
    expect(result.total).toBe(2);
    expect(result.filteredTotal).toBe(1);
  });

  it("paginates filtered results correctly in hideWarmup mode", async () => {
    // 3 non-warmup messages, pageSize=2, page=2 → should return 1 email
    mockIsWarmupEmail
      .mockReturnValueOnce(true)  // msg1 → warmup
      .mockReturnValueOnce(false) // msg2 → keep
      .mockReturnValueOnce(false) // msg3 → keep
      .mockReturnValueOnce(false); // msg4 → keep

    const messages = [1, 2, 3, 4].map((i) =>
      makeFetchMessage({
        uid: i,
        envelope: {
          date: new Date(`2026-02-${15 + i}T10:00:00Z`),
          subject: `Email ${i}`,
          from: [{ name: `From${i}`, address: `f${i}@x.com` }],
          to: [{ name: "To", address: "to@x.com" }],
          messageId: `<msg${i}@x.com>`,
        },
        headers: Buffer.from(`message-id: <msg${i}@x.com>\r\n`),
      }),
    );

    mockImapClient({
      mailbox: { exists: 4 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf(messages)),
    });

    const warmupConfig = { userDomains: ["x.com"] };
    const result = await fetchEmails(
      config,
      "INBOX",
      2,
      2,
      warmupConfig,
      true,
    );

    // 3 non-warmup, sorted newest first: Email 4, Email 3, Email 2
    // page 2 of size 2 → startIdx=2, slice(2,4) → [Email 2]
    expect(result.filteredTotal).toBe(3);
    expect(result.emails).toHaveLength(1);
    expect(result.total).toBe(4);
  });

  it("handles missing envelope date and subject gracefully", async () => {
    const msg = makeFetchMessage({
      uid: 99,
      envelope: {
        date: undefined,
        subject: undefined,
        from: [],
        to: [],
        messageId: undefined,
      },
      flags: new Set(),
      headers: Buffer.from(""),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.subject).toBe("(No Subject)");
    expect(email.from).toEqual({ name: "", address: "" });
    expect(email.to).toEqual([]);
    expect(email.isRead).toBe(false);
    // date should be a valid ISO string (fallback to new Date())
    expect(() => new Date(email.date)).not.toThrow();
  });

  // ─── logout error in finally blocks ──────────────────────────────────────

  it("listFolders still returns folders when logout throws", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "INBOX", path: "INBOX", specialUse: "\\Inbox" },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: 5, unseen: 2 }),
      logout: jest.fn<any>().mockRejectedValue(new Error("Logout failed")),
    });

    const folders = await listFolders(config);

    expect(folders).toHaveLength(1);
    expect(folders[0]!.name).toBe("INBOX");
  });

  it("fetchEmails still returns emails when logout throws", async () => {
    const msg = makeFetchMessage({
      uid: 1,
      envelope: {
        date: new Date("2024-01-01"),
        subject: "Test",
        from: [{ name: "Sender", address: "sender@example.com" }],
        to: [{ name: "Receiver", address: "recv@example.com" }],
        messageId: "<msg-1>",
      },
      flags: new Set(["\\Seen"]),
      headers: Buffer.from(""),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
      logout: jest.fn<any>().mockRejectedValue(new Error("Connection reset")),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result.emails).toHaveLength(1);
    expect(result.total).toBe(1);
  });
});

// ── Branch coverage: extractEnvelopeAddresses ───────────────────────────────

describe("extractEnvelopeAddresses edge cases (via fetchEmails)", () => {
  it("handles null envelope.from and envelope.to", async () => {
    const msg = makeFetchMessage({
      uid: 10,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "Null addrs",
        from: null,
        to: null,
        messageId: "<null-addrs@test.com>",
      },
      headers: Buffer.from("message-id: <null-addrs@test.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.from).toEqual({ name: "", address: "" });
    expect(email.to).toEqual([]);
  });

  it("handles non-array envelope.from (string)", async () => {
    const msg = makeFetchMessage({
      uid: 11,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "String from",
        from: "not-an-array" as unknown,
        to: 123 as unknown,
        messageId: "<str@test.com>",
      },
      headers: Buffer.from("message-id: <str@test.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.from).toEqual({ name: "", address: "" });
    expect(email.to).toEqual([]);
  });

  it("defaults missing name and address to empty strings", async () => {
    const msg = makeFetchMessage({
      uid: 12,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "Partial addr",
        from: [{ name: undefined, address: undefined }],
        to: [{ name: undefined, address: "only-addr@x.com" }],
        messageId: "<partial@test.com>",
      },
      headers: Buffer.from("message-id: <partial@test.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.from).toEqual({ name: "", address: "" });
    expect(email.to).toEqual([{ name: "", address: "only-addr@x.com" }]);
  });
});

// ── Branch coverage: listFolders specialUse and status nulls ────────────────

describe("listFolders branch coverage", () => {
  it("maps specialUse: null to undefined", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "Drafts", path: "Drafts", specialUse: null, flags: new Set() },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: 2, unseen: 1 }),
    });

    const folders = await listFolders(config);

    expect(folders[0]!.specialUse).toBeUndefined();
  });

  it("handles status returning null messages and unseen", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "INBOX", path: "INBOX", specialUse: "\\Inbox", flags: new Set() },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: null, unseen: null }),
    });

    const folders = await listFolders(config);

    expect(folders[0]!.messageCount).toBe(0);
    expect(folders[0]!.unseenCount).toBe(0);
  });
});

// ── Branch coverage: toEmailHeader headers fallback ─────────────────────────

describe("toEmailHeader branch coverage (via fetchEmails)", () => {
  it("falls back to headers map when envelope.messageId and inReplyTo are missing", async () => {
    const msg = makeFetchMessage({
      uid: 20,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "Headers fallback",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: undefined,
        inReplyTo: undefined,
      },
      headers: Buffer.from(
        "message-id: <from-header@test.com>\r\nin-reply-to: <reply-header@test.com>\r\n",
      ),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.messageId).toBe("<from-header@test.com>");
    expect(email.inReplyTo).toBe("<reply-header@test.com>");
  });

  it("handles null headers buffer gracefully", async () => {
    const msg = makeFetchMessage({
      uid: 21,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "No headers",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<env-id@test.com>",
        inReplyTo: undefined,
      },
      headers: null,
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.messageId).toBe("<env-id@test.com>");
    expect(email.inReplyTo).toBeUndefined();
  });

  it("uses fallback date when envelope.date is null", async () => {
    const before = new Date().toISOString();
    const msg = makeFetchMessage({
      uid: 22,
      envelope: {
        date: null,
        subject: "Null date",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<null-date@test.com>",
      },
      headers: Buffer.from("message-id: <null-date@test.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    const after = new Date().toISOString();
    expect(email.date >= before).toBe(true);
    expect(email.date <= after).toBe(true);
  });
});

// ── Branch coverage: mb null / mb.exists undefined ──────────────────────────

describe("fetchEmails mailbox edge cases", () => {
  it("returns empty when client.mailbox is null", async () => {
    mockImapClient({
      mailbox: null,
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result).toEqual({ emails: [], total: 0 });
  });

  it("returns empty when mb.exists is undefined", async () => {
    mockImapClient({
      mailbox: { exists: undefined },
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result).toEqual({ emails: [], total: 0 });
  });
});

// ── Branch coverage: msg.flags undefined ────────────────────────────────────

describe("toEmailHeader flags edge cases (via fetchEmails)", () => {
  it("defaults to empty array when msg.flags is undefined", async () => {
    const msg = makeFetchMessage({
      uid: 30,
      flags: undefined,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "No flags",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<noflags@test.com>",
      },
      headers: Buffer.from("message-id: <noflags@test.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.flags).toEqual([]);
    expect(email.isRead).toBe(false);
  });
});

// ── Branch coverage: header parsing edge cases ──────────────────────────────

describe("toEmailHeader header parsing (via fetchEmails)", () => {
  it("handles header line without colon separator", async () => {
    const msg = makeFetchMessage({
      uid: 31,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "Bad header",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: undefined,
      },
      headers: Buffer.from("malformed-line-no-colon\r\nmessage-id: <fallback@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.messageId).toBe("<fallback@x.com>");
  });

  it("snippet defaults to empty string when subject is undefined", async () => {
    const msg = makeFetchMessage({
      uid: 32,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: undefined,
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<ns@x.com>",
      },
      headers: Buffer.from("message-id: <ns@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.snippet).toBe("");
    expect(email.subject).toBe("(No Subject)");
  });
});

// ── Branch coverage: sort comparator with undefined dates ───────────────────

describe("fetchEmails sort with missing dates", () => {
  it("sorts messages with undefined envelope dates to the end", async () => {
    const msg1 = makeFetchMessage({
      uid: 1,
      envelope: {
        date: undefined,
        subject: "No date",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<nd@x.com>",
      },
      headers: Buffer.from("message-id: <nd@x.com>\r\n"),
    });
    const msg2 = makeFetchMessage({
      uid: 2,
      envelope: {
        date: new Date("2026-02-20T12:00:00Z"),
        subject: "Has date",
        from: [{ name: "C", address: "c@x.com" }],
        to: [{ name: "D", address: "d@x.com" }],
        messageId: "<hd@x.com>",
      },
      headers: Buffer.from("message-id: <hd@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 2 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg1, msg2])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result.emails[0]!.subject).toBe("Has date");
    expect(result.emails[1]!.subject).toBe("No date");
  });

  it("exercises dateB undefined branch when b.envelope is undefined (line 204)", async () => {
    // V8 sort for [a, b] calls comparator(arr[1], arr[0]) — i.e. a=arr[1], b=arr[0].
    // So to hit `b.envelope?.` undefined on line 204, the undefined-envelope message
    // must be FIRST in the array (arr[0] = b).
    const msgNoEnv = {
      uid: 1,
      envelope: undefined,
      flags: new Set(),
      headers: Buffer.from("message-id: <no-env@x.com>\r\n"),
    };
    const msgWithDate = makeFetchMessage({
      uid: 2,
      envelope: {
        date: new Date("2026-02-20T12:00:00Z"),
        subject: "Has date",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<hd2@x.com>",
      },
      headers: Buffer.from("message-id: <hd2@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 2 },
      // msgNoEnv first → b=msgNoEnv in comparator → line 204 b.envelope?. short-circuits
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msgNoEnv, msgWithDate])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result.emails[0]!.subject).toBe("Has date");
    expect(result.emails[1]!.subject).toBe("(No Subject)");
  });

  it("both messages have undefined dates in sort comparator", async () => {
    // Both a and b have envelope defined but date undefined — exercises
    // both line 203 and 204 `date?.getTime()` undefined branches.
    const msg1 = makeFetchMessage({
      uid: 1,
      envelope: {
        date: undefined,
        subject: "No date A",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<ndA@x.com>",
      },
      headers: Buffer.from("message-id: <ndA@x.com>\r\n"),
    });
    const msg2 = makeFetchMessage({
      uid: 2,
      envelope: {
        date: undefined,
        subject: "No date B",
        from: [{ name: "C", address: "c@x.com" }],
        to: [{ name: "D", address: "d@x.com" }],
        messageId: "<ndB@x.com>",
      },
      headers: Buffer.from("message-id: <ndB@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 2 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg1, msg2])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    // Both have date fallback 0, so original order preserved
    expect(result.emails).toHaveLength(2);
  });
});

// ─── listFolders — additional branch coverage ────────────────────────

describe("listFolders — branch coverage", () => {
  it("should include folder when flags is undefined (?.has short-circuit)", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        // flags is undefined — should NOT skip (?.has returns undefined, not true)
        { name: "NoFlags", path: "NoFlags", specialUse: undefined, flags: undefined },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: 5, unseen: 2 }),
    });

    const result = await listFolders(config);

    expect(result).toHaveLength(1);
    expect(result[0]!.name).toBe("NoFlags");
    expect(result[0]!.messageCount).toBe(5);
  });

  it("should use 0 for messages and unseen when status returns nulls", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "INBOX", path: "INBOX", specialUse: "\\Inbox", flags: new Set() },
      ]),
      status: jest.fn<any>().mockResolvedValue({ messages: null, unseen: null }),
    });

    const result = await listFolders(config);

    expect(result[0]!.messageCount).toBe(0);
    expect(result[0]!.unseenCount).toBe(0);
  });

  it("should handle status throwing for a folder", async () => {
    mockImapClient({
      list: jest.fn<any>().mockResolvedValue([
        { name: "BadFolder", path: "BadFolder", flags: new Set() },
      ]),
      status: jest.fn<any>().mockRejectedValue(new Error("STATUS not supported")),
    });

    const result = await listFolders(config);

    expect(result).toHaveLength(1);
    expect(result[0]!.messageCount).toBe(0);
    expect(result[0]!.unseenCount).toBe(0);
  });
});

// ─── fetchEmails — additional branch coverage ───────────────────────

describe("fetchEmails — branch coverage", () => {
  it("should return empty array when mailbox has 0 emails", async () => {
    mockImapClient({
      mailbox: { exists: 0 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result.emails).toHaveLength(0);
    expect(result.total).toBe(0);
  });

  it("should return empty when page exceeds total (end <= 0)", async () => {
    mockImapClient({
      mailbox: { exists: 5 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([])),
    });

    const result = await fetchEmails(config, "INBOX", 100, 10);

    expect(result.emails).toHaveLength(0);
    expect(result.total).toBe(5);
  });

  it("should use fallback date when envelope.date is null", async () => {
    const msg = makeFetchMessage({
      uid: 1,
      envelope: {
        date: null as unknown as Date,
        subject: "No Date",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<nd@x.com>",
      },
      headers: Buffer.from("message-id: <nd@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    // Should fall back to new Date().toISOString()
    expect(result.emails[0]!.date).toBeDefined();
  });

  it("should use messageId from headers when envelope.messageId is missing", async () => {
    const msg = makeFetchMessage({
      uid: 1,
      envelope: {
        date: new Date("2026-01-01"),
        subject: "Test",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: undefined,
      },
      headers: Buffer.from("message-id: <from-header@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    expect(result.emails[0]!.messageId).toBe("<from-header@x.com>");
  });
});

// ── Additional branch coverage: envelope undefined, warmup config combos ────

describe("fetchEmails — envelope and warmup edge cases", () => {
  it("handles msg.envelope being completely undefined", async () => {
    const msg = {
      uid: 50,
      envelope: undefined,
      flags: new Set(["\\Seen"]),
      headers: Buffer.from("message-id: <env-undef@x.com>\r\n"),
    };

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    // All envelope fields should fall back gracefully
    expect(email.subject).toBe("(No Subject)");
    expect(email.from).toEqual({ name: "", address: "" });
    expect(email.to).toEqual([]);
    expect(email.messageId).toBe("<env-undef@x.com>");
    expect(email.snippet).toBe("");
    expect(email.isRead).toBe(true);
  });

  it("passes warmupConfig through to toEmailHeader in normal mode (hideWarmup=false)", async () => {
    mockIsWarmupEmail.mockReturnValue(true);
    const msg = makeFetchMessage();

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const warmupConfig = { userDomains: ["example.com"] };
    // Explicitly pass hideWarmup=false — uses normal pagination path
    const result = await fetchEmails(config, "INBOX", 1, 10, warmupConfig, false);

    // Warmup classification still happens, but no filtering
    expect(result.emails).toHaveLength(1);
    expect(result.emails[0]!.isWarmup).toBe(true);
    expect(result.filteredTotal).toBeUndefined();
  });

  it("returns empty filtered set when all emails are warmup (hideWarmup=true)", async () => {
    mockIsWarmupEmail.mockReturnValue(true);
    const msg = makeFetchMessage();

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const warmupConfig = { userDomains: ["example.com"] };
    const result = await fetchEmails(config, "INBOX", 1, 10, warmupConfig, true);

    expect(result.emails).toHaveLength(0);
    expect(result.filteredTotal).toBe(0);
    expect(result.total).toBe(1);
  });

  it("sort comparator handles envelope with getTime returning 0 for undefined date", async () => {
    const msg1 = makeFetchMessage({
      uid: 1,
      envelope: {
        date: new Date("2026-02-10T10:00:00Z"),
        subject: "With date",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<wd@x.com>",
      },
      headers: Buffer.from("message-id: <wd@x.com>\r\n"),
    });
    const msg2 = {
      uid: 2,
      envelope: undefined, // entire envelope undefined
      flags: new Set(),
      headers: Buffer.from("message-id: <no-env@x.com>\r\n"),
    };

    mockImapClient({
      mailbox: { exists: 2 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg1, msg2])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    // msg1 with date should sort before msg2 without date
    expect(result.emails[0]!.subject).toBe("With date");
    expect(result.emails[1]!.subject).toBe("(No Subject)");
  });

  it("handles envelope.inReplyTo being a truthy value (not falling to header fallback)", async () => {
    const msg = makeFetchMessage({
      uid: 60,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "Reply test",
        from: [{ name: "A", address: "a@x.com" }],
        to: [{ name: "B", address: "b@x.com" }],
        messageId: "<reply-test@x.com>",
        inReplyTo: "<original@x.com>",
      },
      headers: Buffer.from("message-id: <reply-test@x.com>\r\nin-reply-to: <header-reply@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);

    // Should use envelope.inReplyTo, NOT headers fallback
    expect(result.emails[0]!.inReplyTo).toBe("<original@x.com>");
  });

  it("handles address objects with defined name and address (not falling to empty string)", async () => {
    const msg = makeFetchMessage({
      uid: 70,
      envelope: {
        date: new Date("2026-02-20T10:00:00Z"),
        subject: "Full addrs",
        from: [{ name: "Full Name", address: "full@example.com" }],
        to: [
          { name: "Recipient One", address: "r1@example.com" },
          { name: "Recipient Two", address: "r2@example.com" },
        ],
        messageId: "<full-addr@x.com>",
      },
      headers: Buffer.from("message-id: <full-addr@x.com>\r\n"),
    });

    mockImapClient({
      mailbox: { exists: 1 },
      fetch: jest.fn<any>().mockReturnValue(asyncIterableOf([msg])),
    });

    const result = await fetchEmails(config, "INBOX", 1, 10);
    const email = result.emails[0]!;

    expect(email.from).toEqual({ name: "Full Name", address: "full@example.com" });
    expect(email.to).toHaveLength(2);
    expect(email.to[0]).toEqual({ name: "Recipient One", address: "r1@example.com" });
  });
});
