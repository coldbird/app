import axios from "axios";
import { parseStalwartZoneFile, type StalwartDnsRecord } from "./stalwart-zone-parser";

export type StalwartResult = { ok: true } | { ok: false; error: string };

export type StalwartDnsResult =
  | { ok: true; records: StalwartDnsRecord[] }
  | { ok: false; error: string };

// ─── Constants ────────────────────────────────────────────────────────────────

const JMAP_USING = [
  "urn:ietf:params:jmap:core",
  "urn:stalwart:jmap",
] as const;

const ADMIN_ACCOUNT_ID = "d";

// ─── Config ───────────────────────────────────────────────────────────────────

function getConfig(): { baseURL: string; apiKey: string } | null {
  const baseURL = process.env.STALWART_BASE_URL ?? "";
  const apiKey = process.env.STALWART_API_KEY ?? "";
  if (!baseURL || !apiKey) return null;
  return { baseURL, apiKey };
}

// ─── JMAP transport ──────────────────────────────────────────────────────────

type JmapMethodCall = [string, Record<string, unknown>, string];

type JmapResponse = {
  methodResponses: Array<[string, Record<string, unknown>, string]>;
};

async function jmapPost(
  baseURL: string,
  apiKey: string,
  calls: JmapMethodCall[],
): Promise<JmapResponse | null> {
  try {
    const client = axios.create({ baseURL });
    const resp = await client.post<JmapResponse>(
      "/jmap",
      { using: JMAP_USING, methodCalls: calls },
      { headers: { Authorization: `Bearer ${apiKey}` } },
    );
    return resp.data;
  } catch {
    return null;
  }
}

function getMethodResult(
  resp: JmapResponse,
  callId: string,
): Record<string, unknown> | null {
  const entry = resp.methodResponses.find(([, , id]) => id === callId);
  return entry ? entry[1] : null;
}

// ─── Domain lookup ───────────────────────────────────────────────────────────

async function findDomainId(
  baseURL: string,
  apiKey: string,
  domainName: string,
): Promise<string | null> {
  const resp = await jmapPost(baseURL, apiKey, [
    ["x:Domain/query", { accountId: ADMIN_ACCOUNT_ID }, "c0"],
    [
      "x:Domain/get",
      {
        accountId: ADMIN_ACCOUNT_ID,
        "#ids": { resultOf: "c0", name: "x:Domain/query", path: "/ids" },
      },
      "c1",
    ],
  ]);
  if (!resp) return null;

  const result = getMethodResult(resp, "c1");
  const list = result?.list as Array<{ id: string; name: string }> | undefined;
  return list?.find((d) => d.name === domainName)?.id ?? null;
}

// ─── Domain create ────────────────────────────────────────────────────────────

/**
 * Ensures a domain exists in Stalwart. Idempotent — returns ok:true if it
 * already exists. Must be called before creating any accounts on the domain.
 */
export async function ensureStalwartDomain(
  domainName: string,
): Promise<StalwartResult> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, error: "Stalwart not configured" };

  // If the domain already exists, nothing to do.
  const existing = await findDomainId(cfg.baseURL, cfg.apiKey, domainName);
  if (existing) return { ok: true };

  const resp = await jmapPost(cfg.baseURL, cfg.apiKey, [
    [
      "x:Domain/set",
      {
        accountId: ADMIN_ACCOUNT_ID,
        create: {
          new1: { name: domainName },
        },
      },
      "c1",
    ],
  ]);

  if (!resp) return { ok: false, error: "JMAP request failed" };

  const setResult = getMethodResult(resp, "c1");
  const created = setResult?.created as
    | Record<string, { id?: string }>
    | undefined;
  if (created?.new1?.id) return { ok: true };

  const notCreated = setResult?.notCreated as
    | Record<string, { type?: string }>
    | undefined;
  const notCreatedEntry = notCreated?.new1;
  // Treat "already exists" variants as success (race condition / concurrent creation)
  if (
    notCreatedEntry?.type === "alreadyExists" ||
    notCreatedEntry?.type === "primaryKeyViolation"
  ) {
    return { ok: true };
  }

  return {
    ok: false,
    error: `Domain creation failed: ${JSON.stringify(setResult)}`,
  };
}

// ─── Account lookup ──────────────────────────────────────────────────────────

/**
 * Finds a Stalwart account ID by email address.
 * Uses `text` filter (searches all text fields including emailAddress) + a
 * batched `x:Account/get` to verify the exact match.  The `name` filter only
 * searches the local-part field, which is unreliable for accounts created via
 * older API versions that may have stored the full email as the name.
 */
async function findAccountId(
  baseURL: string,
  apiKey: string,
  email: string,
): Promise<string | null> {
  const resp = await jmapPost(baseURL, apiKey, [
    [
      "x:Account/query",
      {
        accountId: ADMIN_ACCOUNT_ID,
        filter: { text: email }, // search all text fields including emailAddress
      },
      "c0",
    ],
    [
      "x:Account/get",
      {
        accountId: ADMIN_ACCOUNT_ID,
        "#ids": { resultOf: "c0", name: "x:Account/query", path: "/ids" },
        properties: ["emailAddress"],
      },
      "c1",
    ],
  ]);
  if (!resp) return null;

  // Prefer exact emailAddress match (guards against text filter over-matching)
  const list = getMethodResult(resp, "c1")?.list as
    | Array<{ id: string; emailAddress: string }>
    | undefined;
  const exact = list?.find(
    (a) => a.emailAddress?.toLowerCase() === email.toLowerCase(),
  );
  return exact?.id ?? list?.[0]?.id ?? null;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/**
 * Builds the JMAP `credentials` map for a Stalwart account.
 *
 * The wire format (discovered empirically — the published docs are incorrect)
 * is a map keyed by numeric index strings, NOT by `"pwd"`.  `allowedIps` must
 * be an empty object `{}`, NOT an empty array `[]`.  Server rejects all
 * variants of `x:AccountPassword/set` with `forbidden` and rejects the docs'
 * `"pwd"` key with `invalidPatch`.
 */
function passwordCredentials(secret: string): Record<string, unknown> {
  return {
    "0": {
      "@type": "Password",
      secret,
      allowedIps: {},
    },
  };
}

/**
 * Updates the password on an existing Stalwart account by replacing the full
 * `credentials` map via `x:Account/set update`.
 */
async function setAccountPassword(
  baseURL: string,
  apiKey: string,
  accountId: string,
  password: string,
): Promise<StalwartResult> {
  const pwResp = await jmapPost(baseURL, apiKey, [
    [
      "x:Account/set",
      {
        accountId: ADMIN_ACCOUNT_ID,
        update: {
          [accountId]: { credentials: passwordCredentials(password) },
        },
      },
      "c2",
    ],
  ]);

  if (!pwResp) return { ok: false, error: "Password update request failed" };

  const pwResult = getMethodResult(pwResp, "c2");
  const updated = pwResult?.updated as Record<string, unknown> | undefined;
  // `updated` returns the patched account id with a null/object value on success.
  if (updated && accountId in updated) return { ok: true };

  return {
    ok: false,
    error: `Password update failed: ${JSON.stringify(pwResult?.notUpdated)}`,
  };
}

/**
 * Creates a Stalwart IMAP/SMTP account for the given email address.
 * Idempotent: if the account already exists, updates the password instead.
 *
 * Password is set inline on create (single round-trip happy path).  On
 * `alreadyExists`/`primaryKeyViolation`, falls back to an update call.
 */
export async function createStalwartAccount(
  email: string,
  password: string,
): Promise<StalwartResult> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, error: "Stalwart not configured" };

  const atIdx = email.indexOf("@");
  if (atIdx < 1) return { ok: false, error: `Invalid email address: ${email}` };
  const localPart = email.slice(0, atIdx);
  const domainName = email.slice(atIdx + 1);

  // Step 1: Resolve Stalwart domain ID
  const domainId = await findDomainId(cfg.baseURL, cfg.apiKey, domainName);
  if (!domainId) {
    return { ok: false, error: `Domain ${domainName} not found in Stalwart` };
  }

  // Step 2: Create the account with password inline
  const createResp = await jmapPost(cfg.baseURL, cfg.apiKey, [
    [
      "x:Account/set",
      {
        accountId: ADMIN_ACCOUNT_ID,
        create: {
          new1: {
            "@type": "User",
            name: localPart,
            domainId,
            credentials: passwordCredentials(password),
            memberGroupIds: {},
            roles: { "@type": "User" },
            permissions: { "@type": "Inherit" },
            quotas: {},
            aliases: {},
            encryptionAtRest: { "@type": "Disabled" },
          },
        },
      },
      "c1",
    ],
  ]);

  if (!createResp) return { ok: false, error: "JMAP request failed" };

  const setResult = getMethodResult(createResp, "c1");
  const created = setResult?.created as
    | Record<string, { id?: string }>
    | undefined;

  // Happy path: account created with password in one call — done.
  if (created?.new1?.id) return { ok: true };

  const notCreated = setResult?.notCreated as
    | Record<
        string,
        { type?: string; objectId?: { object?: string; id?: string } }
      >
    | undefined;
  const notCreatedEntry = notCreated?.new1;
  if (!notCreatedEntry) {
    return {
      ok: false,
      error: `Account creation failed: ${JSON.stringify(setResult)}`,
    };
  }
  // Stalwart reports an existing account as either `alreadyExists` or
  // `primaryKeyViolation` (the latter carries the existing account's id in
  // `objectId.id` — use it directly to skip a query roundtrip).
  const existsTypes = new Set(["alreadyExists", "primaryKeyViolation"]);
  if (notCreatedEntry.type && !existsTypes.has(notCreatedEntry.type)) {
    return {
      ok: false,
      error: `Account creation failed (${notCreatedEntry.type}): ${JSON.stringify(notCreated)}`,
    };
  }
  const accountId =
    notCreatedEntry.objectId?.id ??
    (await findAccountId(cfg.baseURL, cfg.apiKey, email));
  if (!accountId) {
    return {
      ok: false,
      error: "Account exists but ID could not be resolved",
    };
  }

  // Step 3 (fallback): update the existing account's password
  return setAccountPassword(cfg.baseURL, cfg.apiKey, accountId, password);
}

/**
 * Deletes a Stalwart account by email address.
 * Idempotent: returns ok:true if the account does not exist.
 */
export async function deleteStalwartAccount(
  email: string,
): Promise<StalwartResult> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, error: "Stalwart not configured" };

  const accountId = await findAccountId(cfg.baseURL, cfg.apiKey, email);
  if (!accountId) return { ok: true }; // already gone — idempotent

  const resp = await jmapPost(cfg.baseURL, cfg.apiKey, [
    [
      "x:Account/set",
      { accountId: ADMIN_ACCOUNT_ID, destroy: [accountId] },
      "c1",
    ],
  ]);

  if (!resp) return { ok: false, error: "JMAP request failed" };

  const setResult = getMethodResult(resp, "c1");
  const destroyed = setResult?.destroyed as string[] | undefined;
  if (destroyed?.includes(accountId)) return { ok: true };

  const notDestroyed = setResult?.notDestroyed as
    | Record<string, { type: string }>
    | undefined;
  if (notDestroyed?.[accountId]?.type === "notFound") return { ok: true };

  return {
    ok: false,
    error: `Account deletion failed: ${JSON.stringify(setResult?.notDestroyed)}`,
  };
}

/**
 * Fetches the DNS records Stalwart wants set for a domain.
 *
 * Stalwart returns them as a single BIND-format `dnsZoneFile` string on the
 * `x:Domain/get` response.  The string is parsed into structured records the
 * Cloudflare-sync layer can upsert.
 *
 * Returns `{ ok: false }` when Stalwart is unreachable, the domain isn't
 * registered there, or the response is malformed.
 */
export async function getStalwartDnsRecords(
  domainName: string,
): Promise<StalwartDnsResult> {
  const cfg = getConfig();
  if (!cfg) return { ok: false, error: "Stalwart not configured" };

  const domainId = await findDomainId(cfg.baseURL, cfg.apiKey, domainName);
  if (!domainId) {
    return { ok: false, error: `Domain ${domainName} not found in Stalwart` };
  }

  const resp = await jmapPost(cfg.baseURL, cfg.apiKey, [
    [
      "x:Domain/get",
      {
        accountId: ADMIN_ACCOUNT_ID,
        ids: [domainId],
        properties: ["dnsZoneFile"],
      },
      "c0",
    ],
  ]);
  if (!resp) return { ok: false, error: "JMAP request failed" };

  const result = getMethodResult(resp, "c0");
  const list = result?.list as Array<{ dnsZoneFile?: string }> | undefined;
  const zoneFile = list?.[0]?.dnsZoneFile;
  if (!zoneFile) {
    return { ok: false, error: "Domain has no dnsZoneFile" };
  }

  return { ok: true, records: parseStalwartZoneFile(zoneFile) };
}
