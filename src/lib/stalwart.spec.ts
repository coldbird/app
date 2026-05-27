import axios from "axios";
import { createStalwartAccount, deleteStalwartAccount, getStalwartDnsRecords, ensureStalwartDomain } from "./stalwart";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;
const mockPost = jest.fn();

beforeAll(() => {
  mockedAxios.create.mockImplementation(
    () => ({ post: mockPost }) as unknown as ReturnType<typeof axios.create>,
  );
});

beforeEach(() => {
  mockPost.mockReset();
});

// ─── Env helper ──────────────────────────────────────────────────────────────

function withEnv(fn: () => Promise<unknown>) {
  const origBase = process.env.STALWART_BASE_URL;
  const origKey = process.env.STALWART_API_KEY;
  process.env.STALWART_BASE_URL = "https://mail.example.com";
  process.env.STALWART_API_KEY = "API_testkey";
  return fn().finally(() => {
    process.env.STALWART_BASE_URL = origBase;
    process.env.STALWART_API_KEY = origKey;
  });
}

// ─── JMAP response builders ──────────────────────────────────────────────────

function domainResp(domains: Array<{ id: string; name: string }>) {
  return {
    data: {
      methodResponses: [
        ["x:Domain/query", { ids: domains.map((d) => d.id) }, "c0"],
        ["x:Domain/get", { list: domains }, "c1"],
      ],
    },
  };
}

/**
 * Simulates the batched x:Account/query + x:Account/get call used by
 * findAccountId.  Pass the accounts to return (empty array = not found).
 */
function accountFindResp(
  accounts: Array<{ id: string; emailAddress: string }>,
) {
  return {
    data: {
      methodResponses: [
        ["x:Account/query", { ids: accounts.map((a) => a.id) }, "c0"],
        ["x:Account/get", { list: accounts }, "c1"],
      ],
    },
  };
}

function accountCreateResp(created: boolean) {
  return {
    data: {
      methodResponses: [
        [
          "x:Account/set",
          created
            ? { created: { new1: { id: "acct1" } } }
            : { notCreated: { new1: { type: "alreadyExists" } } },
          "c1",
        ],
      ],
    },
  };
}

function passwordUpdateResp(accountId: string, ok: boolean) {
  return {
    data: {
      methodResponses: [
        [
          "x:Account/set",
          ok
            ? { updated: { [accountId]: null } }
            : { notUpdated: { [accountId]: { type: "invalidPatch" } } },
          "c2",
        ],
      ],
    },
  };
}

function accountDestroyResp(accountId: string, ok: boolean) {
  return {
    data: {
      methodResponses: [
        [
          "x:Account/set",
          ok
            ? { destroyed: [accountId] }
            : { notDestroyed: { [accountId]: { type: "unknownError" } } },
          "c1",
        ],
      ],
    },
  };
}

// ─── createStalwartAccount ───────────────────────────────────────────────────

describe("createStalwartAccount", () => {
  it("creates a new account successfully (single round-trip, password inline)", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]))
      .mockResolvedValueOnce(accountCreateResp(true));

    const result = await withEnv(() =>
      createStalwartAccount("alice@example.com", "pass123"),
    );
    expect(result).toEqual({ ok: true });
    // 2 calls: domain lookup + create-with-password (no separate password call)
    expect(mockPost).toHaveBeenCalledTimes(2);

    // Verify the create body contains the password credentials inline
    const [, createBody] = mockPost.mock.calls[1] as [unknown, { methodCalls: Array<[string, { create: { new1: { credentials: Record<string, { secret: string }> } } }, string]> }];
    const newAcct = createBody.methodCalls[0][1].create.new1;
    expect(newAcct.credentials).toEqual({
      "0": { "@type": "Password", secret: "pass123", allowedIps: {} },
    });
  });

  it("updates password when account already exists (idempotent)", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]))
      .mockResolvedValueOnce(accountCreateResp(false))
      .mockResolvedValueOnce(
        accountFindResp([{ id: "acct1", emailAddress: "alice@example.com" }]),
      )
      .mockResolvedValueOnce(passwordUpdateResp("acct1", true));

    const result = await withEnv(() =>
      createStalwartAccount("alice@example.com", "pass123"),
    );
    expect(result).toEqual({ ok: true });
  });

  it("returns ok:false when domain not found in Stalwart", async () => {
    mockPost.mockResolvedValueOnce(domainResp([]));

    const result = await withEnv(() =>
      createStalwartAccount("alice@unknown.com", "pass123"),
    );
    expect(result).toMatchObject({
      ok: false,
      error: expect.stringContaining("unknown.com"),
    });
  });

  it("returns ok:false when JMAP network request fails", async () => {
    mockPost.mockRejectedValue(new Error("Network error"));

    const result = await withEnv(() =>
      createStalwartAccount("alice@example.com", "pass123"),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("returns ok:false with 'Stalwart not configured' when env missing", async () => {
    const orig = process.env.STALWART_BASE_URL;
    process.env.STALWART_BASE_URL = "";
    const result = await createStalwartAccount("alice@example.com", "pass123");
    process.env.STALWART_BASE_URL = orig;
    expect(result).toEqual({ ok: false, error: "Stalwart not configured" });
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("sends Bearer token in Authorization header", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]))
      .mockResolvedValueOnce(accountCreateResp(true));

    await withEnv(() => createStalwartAccount("alice@example.com", "pass123"));

    const [, , config] = mockPost.mock.calls[0] as [
      unknown,
      unknown,
      { headers?: Record<string, string> },
    ];
    expect(config?.headers?.Authorization).toBe("Bearer API_testkey");
  });

  it("returns ok:false when password update also fails", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]))
      .mockResolvedValueOnce(accountCreateResp(false))
      .mockResolvedValueOnce(
        accountFindResp([{ id: "acct1", emailAddress: "alice@example.com" }]),
      )
      .mockResolvedValueOnce(passwordUpdateResp("acct1", false));

    const result = await withEnv(() =>
      createStalwartAccount("alice@example.com", "pass123"),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("returns ok:false for invalid email (no @)", async () => {
    const result = await withEnv(() =>
      createStalwartAccount("invalidemail", "pass123"),
    );
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("Invalid email") });
  });

  it("returns ok:false with creation error type when notCreated is not alreadyExists", async () => {
    const nonExistsResp = {
      data: {
        methodResponses: [
          [
            "x:Account/set",
            { notCreated: { new1: { type: "invalidProperties" } } },
            "c1",
          ],
        ],
      },
    };
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]))
      .mockResolvedValueOnce(nonExistsResp);

    const result = await withEnv(() =>
      createStalwartAccount("alice@example.com", "pass123"),
    );
    expect(result).toMatchObject({
      ok: false,
      error: expect.stringContaining("invalidProperties"),
    });
  });

  it("uses objectId.id from primaryKeyViolation response (no extra query)", async () => {
    const pkvResp = {
      data: {
        methodResponses: [
          [
            "x:Account/set",
            {
              notCreated: {
                new1: {
                  type: "primaryKeyViolation",
                  objectId: { object: "Account", id: "acctE" },
                },
              },
            },
            "c1",
          ],
        ],
      },
    };
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]))
      .mockResolvedValueOnce(pkvResp)
      .mockResolvedValueOnce(passwordUpdateResp("acctE", true));

    const result = await withEnv(() =>
      createStalwartAccount("alice@example.com", "pass123"),
    );
    expect(result).toEqual({ ok: true });
    // 3 calls: domain lookup, create attempt, password update — NO findAccountId
    expect(mockPost).toHaveBeenCalledTimes(3);
  });
});

// ─── deleteStalwartAccount ───────────────────────────────────────────────────

describe("deleteStalwartAccount", () => {
  it("deletes an existing account", async () => {
    mockPost
      .mockResolvedValueOnce(
        accountFindResp([{ id: "acct1", emailAddress: "alice@example.com" }]),
      )
      .mockResolvedValueOnce(accountDestroyResp("acct1", true));

    const result = await withEnv(() =>
      deleteStalwartAccount("alice@example.com"),
    );
    expect(result).toEqual({ ok: true });
  });

  it("returns ok:true when account not found (idempotent)", async () => {
    mockPost.mockResolvedValueOnce(accountFindResp([]));

    const result = await withEnv(() =>
      deleteStalwartAccount("alice@example.com"),
    );
    expect(result).toEqual({ ok: true });
  });

  it("returns ok:false when JMAP delete reports an error", async () => {
    mockPost
      .mockResolvedValueOnce(
        accountFindResp([{ id: "acct1", emailAddress: "alice@example.com" }]),
      )
      .mockResolvedValueOnce(accountDestroyResp("acct1", false));

    const result = await withEnv(() =>
      deleteStalwartAccount("alice@example.com"),
    );
    expect(result).toMatchObject({ ok: false });
  });

  it("returns ok:false when env not configured", async () => {
    const orig = process.env.STALWART_BASE_URL;
    process.env.STALWART_BASE_URL = "";
    const result = await deleteStalwartAccount("alice@example.com");
    process.env.STALWART_BASE_URL = orig;
    expect(result).toEqual({ ok: false, error: "Stalwart not configured" });
    expect(mockPost).not.toHaveBeenCalled();
  });
});

// ─── getStalwartDnsRecords ───────────────────────────────────────────────────

function domainZoneFileResp(zoneFile: string | null) {
  return {
    data: {
      methodResponses: [
        [
          "x:Domain/get",
          { list: zoneFile === null ? [] : [{ dnsZoneFile: zoneFile }] },
          "c0",
        ],
      ],
    },
  };
}

describe("getStalwartDnsRecords", () => {
  const SAMPLE_ZONE = `coldbird.online. IN TXT "v=spf1 mx -all"\ncoldbird.online. IN MX 10 mail.coldbirds.com.\n_dmarc.coldbird.online. IN TXT "v=DMARC1; p=reject"\nv1-ed25519-20260524._domainkey.coldbird.online. IN TXT "v=DKIM1; k=ed25519; p=KEY"\n`;

  it("returns parsed records when Stalwart responds with a zone file", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "coldbird.online" }]))
      .mockResolvedValueOnce(domainZoneFileResp(SAMPLE_ZONE));

    const result = await withEnv(() => getStalwartDnsRecords("coldbird.online")) as { ok: true; records: import("./stalwart-zone-parser").StalwartDnsRecord[] } | { ok: false; error: string };

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.records).toEqual(
      expect.arrayContaining([
        { type: "TXT", name: "coldbird.online", content: "v=spf1 mx -all" },
        { type: "MX", name: "coldbird.online", content: "mail.coldbirds.com", priority: 10 },
        { type: "TXT", name: "_dmarc.coldbird.online", content: "v=DMARC1; p=reject" },
        {
          type: "TXT",
          name: "v1-ed25519-20260524._domainkey.coldbird.online",
          content: "v=DKIM1; k=ed25519; p=KEY",
        },
      ]),
    );
  });

  it("returns ok:false when domain not found in Stalwart", async () => {
    mockPost.mockResolvedValueOnce(domainResp([]));

    const result = await withEnv(() => getStalwartDnsRecords("unknown.com"));
    expect(result).toMatchObject({ ok: false, error: expect.stringContaining("unknown.com") });
  });

  it("returns ok:false when domain has no dnsZoneFile property", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "coldbird.online" }]))
      .mockResolvedValueOnce(domainZoneFileResp(null));

    const result = await withEnv(() => getStalwartDnsRecords("coldbird.online"));
    expect(result).toMatchObject({ ok: false });
  });

  it("returns ok:false when Stalwart not configured", async () => {
    const orig = process.env.STALWART_BASE_URL;
    process.env.STALWART_BASE_URL = "";
    const result = await getStalwartDnsRecords("coldbird.online");
    process.env.STALWART_BASE_URL = orig;
    expect(result).toEqual({ ok: false, error: "Stalwart not configured" });
    expect(mockPost).not.toHaveBeenCalled();
  });

  it("returns ok:false on JMAP network error", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([{ id: "dom1", name: "coldbird.online" }]))
      .mockRejectedValueOnce(new Error("boom"));

    const result = await withEnv(() => getStalwartDnsRecords("coldbird.online"));
    expect(result).toMatchObject({ ok: false });
  });
});

// ─── ensureStalwartDomain ─────────────────────────────────────────────────────

function domainCreateResp(created: boolean) {
  return {
    data: {
      methodResponses: [
        [
          "x:Domain/set",
          created
            ? { created: { new1: { id: "dom-new" } } }
            : { notCreated: { new1: { type: "alreadyExists" } } },
          "c1",
        ],
      ],
    },
  };
}

describe("ensureStalwartDomain", () => {
  it("returns ok:true immediately when domain already exists in Stalwart", async () => {
    mockPost.mockResolvedValueOnce(domainResp([{ id: "dom1", name: "example.com" }]));

    const result = await withEnv(() => ensureStalwartDomain("example.com"));

    expect(result).toEqual({ ok: true });
    // Only one JMAP call (the domain query) — no Domain/set call needed
    expect(mockPost).toHaveBeenCalledTimes(1);
  });

  it("creates domain when it does not exist and returns ok:true", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([]))          // domain not found
      .mockResolvedValueOnce(domainCreateResp(true)); // create succeeds

    const result = await withEnv(() => ensureStalwartDomain("new.example.com"));

    expect(result).toEqual({ ok: true });
    expect(mockPost).toHaveBeenCalledTimes(2);
    const createCall = mockPost.mock.calls[1][1] as { methodCalls: unknown[] };
    const [method, args] = createCall.methodCalls[0] as [string, { create: { new1: { name: string } } }];
    expect(method).toBe("x:Domain/set");
    expect(args.create.new1.name).toBe("new.example.com");
  });

  it("returns ok:true when Stalwart reports alreadyExists (race condition)", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([]))           // not found initially
      .mockResolvedValueOnce(domainCreateResp(false)); // alreadyExists on create

    const result = await withEnv(() => ensureStalwartDomain("new.example.com"));

    expect(result).toEqual({ ok: true });
  });

  it("returns ok:false when JMAP request fails", async () => {
    mockPost
      .mockResolvedValueOnce(domainResp([]))
      .mockResolvedValueOnce(null); // simulate null response

    const result = await withEnv(() => ensureStalwartDomain("new.example.com"));

    expect(result).toMatchObject({ ok: false, error: "JMAP request failed" });
  });

  it("returns ok:false when Stalwart not configured", async () => {
    const orig = process.env.STALWART_BASE_URL;
    process.env.STALWART_BASE_URL = "";
    const result = await ensureStalwartDomain("example.com");
    process.env.STALWART_BASE_URL = orig;
    expect(result).toEqual({ ok: false, error: "Stalwart not configured" });
    expect(mockPost).not.toHaveBeenCalled();
  });
});
