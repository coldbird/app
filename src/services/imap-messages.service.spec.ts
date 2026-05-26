import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import { ImapFlow } from "imapflow";

jest.mock("mailparser", () => ({
  simpleParser: jest.fn<any>(),
}));

import { simpleParser } from "mailparser";
import {
  resolveUidByMessageId,
  fetchEmailByUid,
  searchEmails,
  markAsRead,
  markAsUnread,
  deleteEmail,
  fetchRawEmail,
} from "@/services/imap-messages.service";

// ─── Helpers ────────────────────────────────────────────────────────────────

const config = {
  host: "imap.example.com",
  port: 993,
  secure: true,
  user: "test@example.com",
  pass: "pass",
};

function mockImapClient(overrides: Record<string, unknown> = {}) {
  const client = {
    connect: jest.fn<any>().mockResolvedValue(undefined),
    logout: jest.fn<any>().mockResolvedValue(undefined),
    on: jest.fn<any>(),
    getMailboxLock: jest.fn<any>().mockResolvedValue({ release: jest.fn<any>() }),
    search: jest.fn<any>().mockResolvedValue([]),
    fetchOne: jest.fn<any>().mockResolvedValue(null),
    messageFlagsAdd: jest.fn<any>().mockResolvedValue(true),
    messageFlagsRemove: jest.fn<any>().mockResolvedValue(true),
    messageDelete: jest.fn<any>().mockResolvedValue(true),
    ...overrides,
  };
  (ImapFlow as unknown as jest.Mock<any>).mockImplementation(() => client);
  return client;
}

beforeEach(() => {
  jest.clearAllMocks();
});

// ─── resolveUidByMessageId ──────────────────────────────────────────────────

describe("resolveUidByMessageId", () => {
  it("returns the first UID when a match is found", async () => {
    const client = mockImapClient({
      search: jest.fn<any>().mockResolvedValue([42, 99]),
    });

    const result = await resolveUidByMessageId(config, "INBOX", "<msg-1@example.com>");

    expect(result).toBe(42);
    expect(client.search).toHaveBeenCalledWith(
      { header: { "Message-ID": "<msg-1@example.com>" } },
      { uid: true },
    );
    expect(client.logout).toHaveBeenCalled();
  });

  it("returns null when no match is found", async () => {
    const client = mockImapClient({
      search: jest.fn<any>().mockResolvedValue([]),
    });

    const result = await resolveUidByMessageId(config, "INBOX", "<nonexistent@example.com>");

    expect(result).toBeNull();
    expect(client.logout).toHaveBeenCalled();
  });

  it("falls back to bare message-id (no angle brackets) when bracketed search returns empty", async () => {
    const searchMock = jest.fn<any>()
      .mockResolvedValueOnce([])    // first call with brackets → empty
      .mockResolvedValueOnce([77]); // second call without brackets → found
    const client = mockImapClient({ search: searchMock });

    const result = await resolveUidByMessageId(
      config,
      "INBOX",
      "<CAK9PDN2+special@mail.gmail.com>",
    );

    expect(result).toBe(77);
    expect(searchMock).toHaveBeenCalledTimes(2);
    expect(searchMock).toHaveBeenNthCalledWith(
      1,
      { header: { "Message-ID": "<CAK9PDN2+special@mail.gmail.com>" } },
      { uid: true },
    );
    expect(searchMock).toHaveBeenNthCalledWith(
      2,
      { header: { "Message-ID": "CAK9PDN2+special@mail.gmail.com" } },
      { uid: true },
    );
  });

  it("does not retry bare search when messageId has no angle brackets", async () => {
    const searchMock = jest.fn<any>().mockResolvedValue([]);
    mockImapClient({ search: searchMock });

    const result = await resolveUidByMessageId(config, "INBOX", "bare-id@example.com");

    expect(result).toBeNull();
    expect(searchMock).toHaveBeenCalledTimes(1);
  });
});

// ─── fetchEmailByUid ────────────────────────────────────────────────────────

describe("fetchEmailByUid", () => {
  const fetchOneResult = {
    source: Buffer.from("raw email content"),
    flags: new Set(["\\Seen"]),
    envelope: {
      messageId: "<msg-1@example.com>",
      subject: "Test Subject",
      date: new Date("2030-01-15"),
    },
  };

  const parsedEmail = {
    messageId: "<msg-1@example.com>",
    subject: "Test Subject",
    from: { value: [{ name: "Sender", address: "sender@example.com" }] },
    to: { value: [{ name: "Recipient", address: "recipient@example.com" }] },
    cc: { value: [{ name: "CC", address: "cc@example.com" }] },
    bcc: undefined,
    date: new Date("2030-01-15"),
    text: "Plain text body",
    html: "<p>HTML body</p>",
    inReplyTo: "<prev@example.com>",
    references: ["<ref1@example.com>", "<ref2@example.com>"],
    attachments: [
      { filename: "file.pdf", contentType: "application/pdf", size: 1024 },
    ],
  };

  it("parses a full email and returns all fields", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue(fetchOneResult),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue(parsedEmail);

    const result = await fetchEmailByUid(config, "INBOX", 42);

    expect(result).not.toBeNull();
    expect(result!.uid).toBe(42);
    expect(result!.messageId).toBe("<msg-1@example.com>");
    expect(result!.subject).toBe("Test Subject");
    expect(result!.from).toEqual({ name: "Sender", address: "sender@example.com" });
    expect(result!.to).toEqual([{ name: "Recipient", address: "recipient@example.com" }]);
    expect(result!.cc).toEqual([{ name: "CC", address: "cc@example.com" }]);
    expect(result!.bcc).toEqual([]);
    expect(result!.date).toBe(new Date("2030-01-15").toISOString());
    expect(result!.flags).toEqual(["\\Seen"]);
    expect(result!.isRead).toBe(true);
    expect(result!.htmlBody).toBe("<p>HTML body</p>");
    expect(result!.textBody).toBe("Plain text body");
    expect(result!.inReplyTo).toBe("<prev@example.com>");
    expect(result!.references).toBe("<ref1@example.com> <ref2@example.com>");
    expect(result!.attachments).toEqual([
      { filename: "file.pdf", contentType: "application/pdf", size: 1024, partId: "0" },
    ]);
  });

  it("returns snippet from text body truncated to 150 chars", async () => {
    const longText = "A".repeat(300);
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue(fetchOneResult),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      ...parsedEmail,
      text: longText,
    });

    const result = await fetchEmailByUid(config, "INBOX", 42);

    expect(result!.snippet).toHaveLength(150);
  });

  it("returns null when fetchOne returns null", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue(null),
    });

    const result = await fetchEmailByUid(config, "INBOX", 42);

    expect(result).toBeNull();
  });

  it("returns null when source is missing", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: undefined,
        flags: new Set(),
        envelope: {},
      }),
    });

    const result = await fetchEmailByUid(config, "INBOX", 42);

    expect(result).toBeNull();
  });

  it("always calls logout", async () => {
    const client = mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue(fetchOneResult),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue(parsedEmail);

    await fetchEmailByUid(config, "INBOX", 42);

    expect(client.logout).toHaveBeenCalled();
  });
});

// ─── searchEmails ───────────────────────────────────────────────────────────

describe("searchEmails", () => {
  it("returns matching UIDs", async () => {
    const client = mockImapClient({
      search: jest.fn<any>().mockResolvedValue([10, 20, 30]),
    });

    const result = await searchEmails(config, "INBOX", "hello");

    expect(result).toEqual([10, 20, 30]);
    expect(client.search).toHaveBeenCalledWith(
      {
        or: [
          { from: "hello" },
          { subject: "hello" },
          { body: "hello" },
        ],
      },
      { uid: true },
    );
  });

  it("returns empty array when no results", async () => {
    mockImapClient({
      search: jest.fn<any>().mockResolvedValue([]),
    });

    const result = await searchEmails(config, "INBOX", "nonexistent");

    expect(result).toEqual([]);
  });
});

// ─── markAsRead ─────────────────────────────────────────────────────────────

describe("markAsRead", () => {
  it("calls messageFlagsAdd with \\Seen flag", async () => {
    const client = mockImapClient();

    await markAsRead(config, "INBOX", 42);

    expect(client.messageFlagsAdd).toHaveBeenCalledWith(
      "42",
      ["\\Seen"],
      { uid: true },
    );
  });

  it("always calls logout", async () => {
    const client = mockImapClient();

    await markAsRead(config, "INBOX", 42);

    expect(client.logout).toHaveBeenCalled();
  });
});

// ─── markAsUnread ───────────────────────────────────────────────────────────

describe("markAsUnread", () => {
  it("calls messageFlagsRemove with \\Seen flag", async () => {
    const client = mockImapClient();

    await markAsUnread(config, "INBOX", 42);

    expect(client.messageFlagsRemove).toHaveBeenCalledWith(
      "42",
      ["\\Seen"],
      { uid: true },
    );
  });

  it("always calls logout", async () => {
    const client = mockImapClient();

    await markAsUnread(config, "INBOX", 42);

    expect(client.logout).toHaveBeenCalled();
  });
});

// ─── deleteEmail ────────────────────────────────────────────────────────────

describe("deleteEmail", () => {
  it("calls messageDelete with the UID", async () => {
    const client = mockImapClient();

    await deleteEmail(config, "INBOX", 42);

    expect(client.messageDelete).toHaveBeenCalledWith("42", { uid: true });
  });

  it("always calls logout", async () => {
    const client = mockImapClient();

    await deleteEmail(config, "INBOX", 42);

    expect(client.logout).toHaveBeenCalled();
  });
});

// ─── fetchRawEmail ──────────────────────────────────────────────────────────

describe("fetchRawEmail", () => {
  it("returns raw source as a string", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: Buffer.from("raw email content"),
      }),
    });

    const result = await fetchRawEmail(config, "INBOX", 42);

    expect(result).toBe("raw email content");
  });

  it("returns null when fetchOne returns null", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue(null),
    });

    const result = await fetchRawEmail(config, "INBOX", 42);

    expect(result).toBeNull();
  });

  it("returns null when source is missing", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({ source: undefined }),
    });

    const result = await fetchRawEmail(config, "INBOX", 42);

    expect(result).toBeNull();
  });

  it("always calls logout", async () => {
    const client = mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: Buffer.from("raw email content"),
      }),
    });

    await fetchRawEmail(config, "INBOX", 42);

    expect(client.logout).toHaveBeenCalled();
  });
});

// ─── Branch coverage: fetchEmailByUid envelope fallbacks ────────────────────

describe("fetchEmailByUid – envelope fallbacks", () => {
  const baseSource = Buffer.from("raw email content");

  it("falls back to parsed values when envelope fields are null", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: new Set(),
        envelope: { messageId: null, subject: null, date: null },
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<parsed@example.com>",
      subject: "Parsed Subject",
      from: { value: [{ name: "Sender", address: "sender@example.com" }] },
      to: undefined,
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-06-01"),
      text: "body",
      html: "<p>body</p>",
      references: [],
      attachments: [],
    });

    const result = await fetchEmailByUid(config, "INBOX", 1);

    expect(result!.messageId).toBe("<parsed@example.com>");
    expect(result!.subject).toBe("Parsed Subject");
    expect(result!.date).toBe(new Date("2030-06-01").toISOString());
  });

  it("uses defaults when both envelope and parsed fields are missing", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: new Set(),
        envelope: undefined,
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: undefined,
      subject: undefined,
      from: { value: [] },
      to: undefined,
      cc: undefined,
      bcc: undefined,
      date: undefined,
      text: undefined,
      html: false,
      references: undefined,
      attachments: undefined,
    });

    const result = await fetchEmailByUid(config, "INBOX", 1);

    expect(result!.messageId).toBe("");
    expect(result!.subject).toBe("(No Subject)");
    expect(result!.snippet).toBe("");
    expect(result!.htmlBody).toBe("");
    expect(result!.textBody).toBe("");
    expect(result!.flags).toEqual([]);
    expect(result!.attachments).toEqual([]);
    expect(result!.from).toEqual({ name: "", address: "" });
    expect(result!.references).toBeUndefined();
    // date falls back to new Date().toISOString() — just check it's a valid ISO string
    expect(result!.date).toMatch(/^\d{4}-\d{2}-\d{2}T/);
  });

  it("handles address values with undefined name and address", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: new Set(),
        envelope: { messageId: "<e@x.com>", subject: "S", date: new Date("2030-01-01") },
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<e@x.com>",
      subject: "S",
      from: { value: [{ name: undefined, address: undefined }] },
      to: { value: [{ name: undefined, address: "to@x.com" }] },
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-01-01"),
      text: "txt",
      html: "<p>h</p>",
      references: undefined,
      attachments: [],
    });

    const result = await fetchEmailByUid(config, "INBOX", 2);

    expect(result!.from).toEqual({ name: "", address: "" });
    expect(result!.to).toEqual([{ name: "", address: "to@x.com" }]);
  });
});

// ─── Branch coverage: fetchEmailByUid parsed field edge cases ───────────────

describe("fetchEmailByUid – parsed fields edge cases", () => {
  const baseSource = Buffer.from("raw email content");
  const baseEnvelope = {
    messageId: "<msg@example.com>",
    subject: "Sub",
    date: new Date("2030-01-01"),
  };

  it("handles html=false, text=null, and attachments with missing filenames", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: new Set(["\\Flagged"]),
        envelope: baseEnvelope,
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<msg@example.com>",
      subject: "Sub",
      from: { value: [{ name: "A", address: "a@b.com" }] },
      to: { value: [] },
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-01-01"),
      text: null,
      html: false,
      references: "single-ref-string",
      attachments: [
        { filename: undefined, contentType: undefined, size: undefined },
        { filename: "report.csv", contentType: "text/csv", size: 500 },
      ],
    });

    const result = await fetchEmailByUid(config, "INBOX", 5);

    expect(result!.htmlBody).toBe("");
    expect(result!.textBody).toBe("");
    expect(result!.snippet).toBe("");
    expect(result!.flags).toEqual(["\\Flagged"]);
    expect(result!.isRead).toBe(false);
    expect(result!.references).toBe("single-ref-string");
    expect(result!.attachments).toEqual([
      { filename: "attachment-0", contentType: "application/octet-stream", size: 0, partId: "0" },
      { filename: "report.csv", contentType: "text/csv", size: 500, partId: "1" },
    ]);
  });

  it("handles from as an array of AddressObjects", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: new Set(),
        envelope: baseEnvelope,
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<msg@example.com>",
      subject: "Sub",
      from: [
        { value: [{ name: "First", address: "first@b.com" }] },
        { value: [{ name: "Second", address: "second@b.com" }] },
      ],
      to: [{ value: [{ name: "R1", address: "r1@b.com" }] }],
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-01-01"),
      text: "txt",
      html: "<b>hi</b>",
      references: ["<r1>", "<r2>"],
      attachments: [],
    });

    const result = await fetchEmailByUid(config, "INBOX", 7);

    expect(result!.from).toEqual({ name: "First", address: "first@b.com" });
    expect(result!.to).toEqual([{ name: "R1", address: "r1@b.com" }]);
  });

  it("handles flags being undefined on the raw message", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: undefined,
        envelope: baseEnvelope,
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<msg@example.com>",
      subject: "Sub",
      from: { value: [{ name: "A", address: "a@b.com" }] },
      to: undefined,
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-01-01"),
      text: "hello",
      html: "<p>hello</p>",
      references: undefined,
      attachments: [],
    });

    const result = await fetchEmailByUid(config, "INBOX", 9);

    expect(result!.flags).toEqual([]);
    expect(result!.isRead).toBe(false);
  });

  it("handles AddressObject with undefined value property", async () => {
    mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: baseSource,
        flags: new Set(),
        envelope: baseEnvelope,
      }),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<msg@example.com>",
      subject: "Sub",
      from: { value: undefined },
      to: { value: undefined },
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-01-01"),
      text: "hi",
      html: "<p>hi</p>",
      references: undefined,
      attachments: [],
    });

    const result = await fetchEmailByUid(config, "INBOX", 11);

    expect(result!.from).toEqual({ name: "", address: "" });
    expect(result!.to).toEqual([]);
  });
});

// ─── Branch coverage: logout throwing in finally blocks ─────────────────────

describe("logout error suppression in finally blocks", () => {
  it("resolveUidByMessageId still returns result when logout throws", async () => {
    const client = mockImapClient({
      search: jest.fn<any>().mockResolvedValue([55]),
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });

    const result = await resolveUidByMessageId(config, "INBOX", "<msg@example.com>");

    expect(result).toBe(55);
    expect(client.logout).toHaveBeenCalled();
  });

  it("searchEmails still returns results when logout throws", async () => {
    const client = mockImapClient({
      search: jest.fn<any>().mockResolvedValue([10, 20]),
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });

    const result = await searchEmails(config, "INBOX", "test");

    expect(result).toEqual([10, 20]);
    expect(client.logout).toHaveBeenCalled();
  });

  it("markAsRead completes when logout throws", async () => {
    const client = mockImapClient({
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });

    await expect(markAsRead(config, "INBOX", 42)).resolves.toBeUndefined();
    expect(client.logout).toHaveBeenCalled();
  });

  it("markAsUnread completes when logout throws", async () => {
    const client = mockImapClient({
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });

    await expect(markAsUnread(config, "INBOX", 42)).resolves.toBeUndefined();
    expect(client.logout).toHaveBeenCalled();
  });

  it("deleteEmail completes when logout throws", async () => {
    const client = mockImapClient({
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });

    await expect(deleteEmail(config, "INBOX", 42)).resolves.toBeUndefined();
    expect(client.logout).toHaveBeenCalled();
  });

  it("fetchEmailByUid still returns result when logout throws", async () => {
    const client = mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: Buffer.from("raw email content"),
        flags: new Set(),
        envelope: {
          messageId: "<msg@example.com>",
          subject: "Sub",
          date: new Date("2030-01-01"),
        },
      }),
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });
    (simpleParser as jest.Mock<any>).mockResolvedValue({
      messageId: "<msg@example.com>",
      subject: "Sub",
      from: { value: [{ name: "A", address: "a@b.com" }] },
      to: undefined,
      cc: undefined,
      bcc: undefined,
      date: new Date("2030-01-01"),
      text: "body",
      html: "<p>body</p>",
      references: undefined,
      attachments: [],
    });

    const result = await fetchEmailByUid(config, "INBOX", 42);

    expect(result).not.toBeNull();
    expect(result!.messageId).toBe("<msg@example.com>");
    expect(client.logout).toHaveBeenCalled();
  });

  it("fetchRawEmail still returns result when logout throws", async () => {
    const client = mockImapClient({
      fetchOne: jest.fn<any>().mockResolvedValue({
        source: Buffer.from("raw content"),
      }),
      logout: jest.fn<any>().mockRejectedValue(new Error("logout failed")),
    });

    const result = await fetchRawEmail(config, "INBOX", 42);

    expect(result).toBe("raw content");
    expect(client.logout).toHaveBeenCalled();
  });
});

// ─ Branch coverage: IMAP client error handler fires ───────────────────────

describe("IMAP client error handler", () => {
  it("error handler on client does not throw", async () => {
    let errorHandler: ((err: Error) => void) | undefined;
    const client = mockImapClient({
      on: jest.fn<any>().mockImplementation((event: string, handler: (err: Error) => void) => {
        if (event === "error") errorHandler = handler;
      }),
      search: jest.fn<any>().mockResolvedValue([1]),
    });

    await resolveUidByMessageId(config, "INBOX", "<msg@example.com>");

    // Invoke the error handler — should be a no-op
    expect(errorHandler).toBeDefined();
    expect(() => errorHandler!(new Error("connection reset"))).not.toThrow();
    expect(client.connect).toHaveBeenCalled();
  });
});
