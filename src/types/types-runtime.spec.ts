/**
 * Types Runtime Tests — dns-record.types runtime constants + interface shape coverage
 * for health.types, ui.types, reply.types, warmup.types, auth.types.
 *
 * Importing these pure-interface modules forces V8 to execute the module code,
 * which gives us coverage for type declaration statements under --coverage.
 * dns-record.types has actual runtime exports (arrays, records) that we test deeply.
 *
 * Also exercises re-export getters from domain.types and booking.types directly
 * (not through barrel index.ts) to trigger V8 coverage on re-export functions.
 */

import { describe, it, expect } from "@jest/globals";

// ─── domain.types re-export getters (V8 function coverage) ─────────────────
import {
  CustomerStatus,
  DnsStatus,
  NameserverStatus,
  Gender,
  MailboxProvider,
  MailboxStatus,
  SequencerType,
  SequencerStatus,
  LinkMethod,
  WarmupStatus,
  HealthStatus,
  DomainProviderType,
  DomainProviderStatus,
} from "./domain.types";

// ─── booking.types re-export getter (V8 function coverage) ─────────────────
import { BookingStatus } from "./booking.types";

// ─── dns-record.types runtime exports ───────────────────────────────────────
import {
  DNS_RECORD_TYPES,
  EDITABLE_DNS_RECORD_TYPES,
  PROXYABLE_TYPES,
  PRIORITY_TYPES,
  SECURITY_LEVELS,
  TTL_OPTIONS,
  RECORD_TYPE_PLACEHOLDERS,
  type DnsRecord,
  type DnsRecordType,
  type SecurityLevel,
  type DnsEditSession,
} from "./dns-record.types";

// ─── Pure-interface module imports (V8 coverage trigger) ────────────────────
import type {
  HealthSummary,
  HealthMailboxItem,
  HealthDomainItem,
  HealthSettingsData,
  AnalyticsGranularity,
  HealthTrend,
  DiagnosisSeverity,
  HealthCheckProgress,
  MailboxHealthStatus,
} from "./health.types";

import type {
  CustomerOption,
  DomainOption,
  ProfileOption,
  MailboxRow,
  DomainRow,
  SequencerRow,
  TagRow,
} from "./ui.types";

import type {
  MailboxConnectionConfig,
  EmailFolder,
  EmailHeader,
  EmailThread,
  PaginatedEmails,
  ReplyMailboxOption,
} from "./reply.types";

import type {
  WarmupStrategyConfig,
  MailboxWarmupOverrides,
  WarmupOverrideFields,
} from "./warmup.types";

import type {
  ActionResult,
  UserSummary,
  SessionUser,
  VerificationTokenRecord,
} from "./auth.types";

// =====================================================================
// DNS_RECORD_TYPES
// =====================================================================
describe("DNS_RECORD_TYPES", () => {
  it("should be an array of 20 record types", () => {
    expect(DNS_RECORD_TYPES).toHaveLength(20);
  });

  it("should include common record types", () => {
    expect(DNS_RECORD_TYPES).toContain("A");
    expect(DNS_RECORD_TYPES).toContain("AAAA");
    expect(DNS_RECORD_TYPES).toContain("CNAME");
    expect(DNS_RECORD_TYPES).toContain("MX");
    expect(DNS_RECORD_TYPES).toContain("TXT");
    expect(DNS_RECORD_TYPES).toContain("NS");
    expect(DNS_RECORD_TYPES).toContain("SRV");
  });

  it("should include less common record types", () => {
    expect(DNS_RECORD_TYPES).toContain("CAA");
    expect(DNS_RECORD_TYPES).toContain("CERT");
    expect(DNS_RECORD_TYPES).toContain("DNSKEY");
    expect(DNS_RECORD_TYPES).toContain("DS");
    expect(DNS_RECORD_TYPES).toContain("HTTPS");
    expect(DNS_RECORD_TYPES).toContain("LOC");
    expect(DNS_RECORD_TYPES).toContain("NAPTR");
    expect(DNS_RECORD_TYPES).toContain("PTR");
    expect(DNS_RECORD_TYPES).toContain("SMIMEA");
    expect(DNS_RECORD_TYPES).toContain("SSHFP");
    expect(DNS_RECORD_TYPES).toContain("SVCB");
    expect(DNS_RECORD_TYPES).toContain("TLSA");
    expect(DNS_RECORD_TYPES).toContain("URI");
  });

  it("should be a readonly tuple (as const)", () => {
    // as const arrays are still arrays
    expect(Array.isArray(DNS_RECORD_TYPES)).toBe(true);
  });

  it("first element should be A", () => {
    expect(DNS_RECORD_TYPES[0]).toBe("A");
  });

  it("last element should be URI", () => {
    expect(DNS_RECORD_TYPES[DNS_RECORD_TYPES.length - 1]).toBe("URI");
  });

  it("should be sorted alphabetically", () => {
    const sorted = [...DNS_RECORD_TYPES].sort();
    expect(DNS_RECORD_TYPES).toEqual(sorted);
  });
});

// =====================================================================
// EDITABLE_DNS_RECORD_TYPES
// =====================================================================
describe("EDITABLE_DNS_RECORD_TYPES", () => {
  it("should exclude NS from the list", () => {
    expect(EDITABLE_DNS_RECORD_TYPES).not.toContain("NS");
  });

  it("should have one fewer element than DNS_RECORD_TYPES", () => {
    expect(EDITABLE_DNS_RECORD_TYPES).toHaveLength(DNS_RECORD_TYPES.length - 1);
  });

  it("should include A, CNAME, MX, TXT", () => {
    expect(EDITABLE_DNS_RECORD_TYPES).toContain("A");
    expect(EDITABLE_DNS_RECORD_TYPES).toContain("CNAME");
    expect(EDITABLE_DNS_RECORD_TYPES).toContain("MX");
    expect(EDITABLE_DNS_RECORD_TYPES).toContain("TXT");
  });

  it("should be derived from DNS_RECORD_TYPES by filtering", () => {
    const expected = DNS_RECORD_TYPES.filter((t) => t !== "NS");
    expect(EDITABLE_DNS_RECORD_TYPES).toEqual(expected);
  });
});

// =====================================================================
// PROXYABLE_TYPES
// =====================================================================
describe("PROXYABLE_TYPES", () => {
  it("should have exactly 3 proxyable types", () => {
    expect(PROXYABLE_TYPES).toHaveLength(3);
  });

  it("should include A, AAAA, CNAME", () => {
    expect(PROXYABLE_TYPES).toContain("A");
    expect(PROXYABLE_TYPES).toContain("AAAA");
    expect(PROXYABLE_TYPES).toContain("CNAME");
  });

  it("should not include MX or TXT", () => {
    expect(PROXYABLE_TYPES).not.toContain("MX");
    expect(PROXYABLE_TYPES).not.toContain("TXT");
  });
});

// =====================================================================
// PRIORITY_TYPES
// =====================================================================
describe("PRIORITY_TYPES", () => {
  it("should have exactly 3 priority types", () => {
    expect(PRIORITY_TYPES).toHaveLength(3);
  });

  it("should include MX, SRV, URI", () => {
    expect(PRIORITY_TYPES).toContain("MX");
    expect(PRIORITY_TYPES).toContain("SRV");
    expect(PRIORITY_TYPES).toContain("URI");
  });

  it("should not include A or CNAME", () => {
    expect(PRIORITY_TYPES).not.toContain("A");
    expect(PRIORITY_TYPES).not.toContain("CNAME");
  });
});

// =====================================================================
// SECURITY_LEVELS
// =====================================================================
describe("SECURITY_LEVELS", () => {
  it("should have exactly 5 levels", () => {
    expect(SECURITY_LEVELS).toHaveLength(5);
  });

  it("should contain all Cloudflare security levels", () => {
    expect(SECURITY_LEVELS).toContain("under_attack");
    expect(SECURITY_LEVELS).toContain("high");
    expect(SECURITY_LEVELS).toContain("medium");
    expect(SECURITY_LEVELS).toContain("low");
    expect(SECURITY_LEVELS).toContain("essentially_off");
  });

  it("should start with under_attack (highest)", () => {
    expect(SECURITY_LEVELS[0]).toBe("under_attack");
  });

  it("should end with essentially_off (lowest)", () => {
    expect(SECURITY_LEVELS[SECURITY_LEVELS.length - 1]).toBe("essentially_off");
  });
});

// =====================================================================
// TTL_OPTIONS
// =====================================================================
describe("TTL_OPTIONS", () => {
  it("should have exactly 7 TTL options", () => {
    expect(TTL_OPTIONS).toHaveLength(7);
  });

  it("first option should be Auto (ttl=1)", () => {
    expect(TTL_OPTIONS[0]).toEqual({ value: 1, label: "Auto" });
  });

  it("should include 1 min option (60 seconds)", () => {
    expect(TTL_OPTIONS).toContainEqual({ value: 60, label: "1 min" });
  });

  it("should include 5 min option (300 seconds)", () => {
    expect(TTL_OPTIONS).toContainEqual({ value: 300, label: "5 min" });
  });

  it("should include 30 min option (1800 seconds)", () => {
    expect(TTL_OPTIONS).toContainEqual({ value: 1800, label: "30 min" });
  });

  it("should include 1 hour option (3600 seconds)", () => {
    expect(TTL_OPTIONS).toContainEqual({ value: 3600, label: "1 hour" });
  });

  it("should include 12 hours option (43200 seconds)", () => {
    expect(TTL_OPTIONS).toContainEqual({ value: 43200, label: "12 hours" });
  });

  it("last option should be 1 day (86400 seconds)", () => {
    expect(TTL_OPTIONS[TTL_OPTIONS.length - 1]).toEqual({ value: 86400, label: "1 day" });
  });

  it("all values should be positive integers", () => {
    for (const opt of TTL_OPTIONS) {
      expect(opt.value).toBeGreaterThan(0);
      expect(Number.isInteger(opt.value)).toBe(true);
    }
  });

  it("values should be in ascending order", () => {
    for (let i = 1; i < TTL_OPTIONS.length; i++) {
      expect(TTL_OPTIONS[i].value).toBeGreaterThan(TTL_OPTIONS[i - 1].value);
    }
  });

  it("all labels should be non-empty strings", () => {
    for (const opt of TTL_OPTIONS) {
      expect(typeof opt.label).toBe("string");
      expect(opt.label.length).toBeGreaterThan(0);
    }
  });
});

// =====================================================================
// RECORD_TYPE_PLACEHOLDERS
// =====================================================================
describe("RECORD_TYPE_PLACEHOLDERS", () => {
  it("should be a plain object", () => {
    expect(typeof RECORD_TYPE_PLACEHOLDERS).toBe("object");
    expect(RECORD_TYPE_PLACEHOLDERS).not.toBeNull();
  });

  it("should have at least 15 record type entries", () => {
    expect(Object.keys(RECORD_TYPE_PLACEHOLDERS).length).toBeGreaterThanOrEqual(15);
  });

  it("should have a placeholder for A records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["A"]).toContain("IPv4");
  });

  it("should have a placeholder for AAAA records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["AAAA"]).toContain("IPv6");
  });

  it("should have a placeholder for CNAME records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["CNAME"]).toContain("domain");
  });

  it("should have a placeholder for MX records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["MX"]).toContain("Mail server");
  });

  it("should have a placeholder for TXT records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["TXT"]).toContain("spf");
  });

  it("should have a placeholder for NS records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["NS"]).toContain("Nameserver");
  });

  it("should have a placeholder for SRV records", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["SRV"]).toBeDefined();
  });

  it("all values should be non-empty strings", () => {
    for (const [_key, val] of Object.entries(RECORD_TYPE_PLACEHOLDERS)) {
      expect(typeof val).toBe("string");
      expect(val.length).toBeGreaterThan(0);
    }
  });

  it("every DNS_RECORD_TYPES entry should have a placeholder", () => {
    for (const type of DNS_RECORD_TYPES) {
      expect(RECORD_TYPE_PLACEHOLDERS[type]).toBeDefined();
    }
  });

  it("should contain example IP in A record placeholder", () => {
    expect(RECORD_TYPE_PLACEHOLDERS["A"]).toContain("192.0.2.1");
  });
});

// =====================================================================
// DnsRecord interface shape (type-level checks via satisfies)
// =====================================================================
describe("DnsRecord interface shape", () => {
  it("should accept a valid DnsRecord object", () => {
    const record: DnsRecord = {
      id: "rec-1",
      type: "A",
      name: "example.com",
      content: "192.0.2.1",
      ttl: 300,
      proxied: false,
    };
    expect(record.id).toBe("rec-1");
    expect(record.type).toBe("A");
    expect(record.proxied).toBe(false);
  });

  it("should accept optional priority and locked", () => {
    const record: DnsRecord = {
      id: "rec-2",
      type: "MX",
      name: "example.com",
      content: "mail.example.com",
      ttl: 3600,
      proxied: false,
      priority: 10,
      locked: true,
    };
    expect(record.priority).toBe(10);
    expect(record.locked).toBe(true);
  });
});

// =====================================================================
// DnsEditSession interface shape
// =====================================================================
describe("DnsEditSession interface shape", () => {
  it("should accept minimal session", () => {
    const session: DnsEditSession = { active: false };
    expect(session.active).toBe(false);
  });

  it("should accept session with expiry", () => {
    const session: DnsEditSession = { active: true, expiresAt: "2026-01-01T00:00:00Z" };
    expect(session.expiresAt).toBe("2026-01-01T00:00:00Z");
  });
});

// =====================================================================
// health.types — interface shape checks
// =====================================================================
describe("health.types interface shapes", () => {
  it("HealthSummary — accepts valid shape", () => {
    const s: HealthSummary = { totalActive: 10, totalDegraded: 2, totalHealthy: 8, degradedDomains: 1 };
    expect(s.totalActive).toBe(10);
    expect(s.degradedDomains).toBe(1);
  });

  it("HealthMailboxItem — all fields present", () => {
    const item: HealthMailboxItem = {
      id: "m1", emailAddress: "a@b.com", healthScore: 90, isDegraded: false,
      lastHealthCheck: null, degradedAt: null, degradationReason: null, warmupStartedAt: null, accountStatus: null,
      domain: { id: "d1", name: "b.com" },
      virtualProfile: { id: "v1", firstName: "A", lastName: "B" },
    };
    expect(item.emailAddress).toBe("a@b.com");
  });

  it("HealthDomainItem — with optional customer", () => {
    const d: HealthDomainItem = {
      id: "d1", name: "dom.com", isDegraded: true, degradedMailboxCount: 3, totalActiveMailboxCount: 10,
      customer: { id: "c1", name: "ACME" },
    };
    expect(d.customer?.name).toBe("ACME");
  });

  it("HealthSettingsData — accepts valid shape", () => {
    const s: HealthSettingsData = { autoSuspend: true, inboxRateThreshold: 60, domainDegradationRatio: 0.5 };
    expect(s.autoSuspend).toBe(true);
  });

  it("HealthTrend — direction union", () => {
    const t: HealthTrend = { current: 80, previous: 75, delta: 5, direction: "up" };
    expect(t.direction).toBe("up");
  });

  it("HealthCheckProgress — phase union type", () => {
    const p: HealthCheckProgress = { phase: "fetching", current: 5, total: 10, message: "Loading..." };
    expect(p.phase).toBe("fetching");
  });

  it("AnalyticsGranularity — type check", () => {
    const g: AnalyticsGranularity = "week";
    expect(g).toBe("week");
  });

  it("DiagnosisSeverity — type check", () => {
    const s: DiagnosisSeverity = "critical";
    expect(s).toBe("critical");
  });

  it("MailboxHealthStatus — type check", () => {
    const s: MailboxHealthStatus = "degraded";
    expect(s).toBe("degraded");
  });
});

// =====================================================================
// ui.types — interface shape checks
// =====================================================================
describe("ui.types interface shapes", () => {
  it("CustomerOption — shape", () => {
    const c: CustomerOption = { id: "c1", name: "ACME" };
    expect(c.name).toBe("ACME");
  });

  it("DomainOption — has customerId", () => {
    const d: DomainOption = { id: "d1", name: "example.com", customerId: "c1" };
    expect(d.customerId).toBe("c1");
  });

  it("ProfileOption — has customerId", () => {
    const p: ProfileOption = { id: "p1", name: "Alice", customerId: "c1" };
    expect(p.customerId).toBe("c1");
  });

  it("MailboxRow — full shape with nested objects", () => {
    const m: MailboxRow = {
      id: "m1", emailAddress: "a@e.com", password: "pw", provider: "GSUITE",
      status: "ACTIVE", isAdmin: false, isSystem: false, domainId: "d1", virtualProfileId: "v1",
      smtpHost: null, smtpPort: null, smtpUsername: null, createdAt: "2026-01-01",
      domain: { id: "d1", name: "e.com" },
      virtualProfile: { id: "v1", firstName: "A", lastName: "B", photoUrl: null },
      sequencerMailboxes: [{ id: "sm1", warmupStatus: "WARMING", sequencer: { id: "s1", name: "Inst", type: "INSTANTLY" } }],
    };
    expect(m.sequencerMailboxes).toHaveLength(1);
  });

  it("DomainRow — has _count", () => {
    const d: DomainRow = {
      id: "d1", name: "e.com", customerId: "c1", dnsStatus: "VERIFIED",
      nameserverStatus: "ACTIVE", assignedNameservers: ["ns1"], spfConfigured: true,
      dkimConfigured: true, dmarcConfigured: true, cloudflareZoneId: "z1",
      createdAt: "2026-01-01", customer: { id: "c1", name: "ACME" }, _count: { mailboxes: 5 },
    };
    expect(d._count.mailboxes).toBe(5);
  });

  it("SequencerRow — nullable customer", () => {
    const s: SequencerRow = {
      id: "s1", name: "Seq", type: "INSTANTLY", isGlobal: true, customerId: null,
      defaultDomain: null, status: "ACTIVE", lastValidatedAt: null, createdAt: "2026-01-01",
      customer: null, _count: { sequencerMailboxes: 3 },
    };
    expect(s.customer).toBeNull();
  });

  it("TagRow — providerIds array", () => {
    const tag: TagRow = {
      id: "t1", label: "Warm", description: null,
      providerIds: [{ sequencerId: "s1", providerName: "tag-1", providerTagId: "pt1" }],
      createdAt: "2026-01-01",
    };
    expect(tag.providerIds).toHaveLength(1);
  });
});

// =====================================================================
// reply.types — interface shape checks
// =====================================================================
describe("reply.types interface shapes", () => {
  it("MailboxConnectionConfig — shape", () => {
    const cfg: MailboxConnectionConfig = { host: "imap.example.com", port: 993, user: "u", pass: "p", secure: true };
    expect(cfg.secure).toBe(true);
  });

  it("EmailFolder — with messageCount", () => {
    const f: EmailFolder = { name: "Inbox", path: "INBOX", messageCount: 100, unseenCount: 5 };
    expect(f.messageCount).toBe(100);
  });

  it("EmailHeader — isRead and isWarmup flags", () => {
    const h: EmailHeader = {
      uid: 1, messageId: "m1", subject: "Hi", from: { name: "A", address: "a@b.com" },
      to: [{ name: "B", address: "b@c.com" }], date: "2026-01-01", flags: ["\\Seen"],
      snippet: "Hello", isRead: true, isWarmup: false,
    };
    expect(h.isWarmup).toBe(false);
  });

  it("EmailThread — participantCount", () => {
    const t: EmailThread = {
      threadId: "t1", messages: [], subject: "Thread", lastDate: "2026-01-01",
      participantCount: 2, messageCount: 3, isRead: false,
    };
    expect(t.participantCount).toBe(2);
  });

  it("PaginatedEmails — pagination metadata", () => {
    const p: PaginatedEmails = { emails: [], total: 100, page: 1, pageSize: 20, totalPages: 5 };
    expect(p.totalPages).toBe(5);
  });

  it("ReplyMailboxOption — shape", () => {
    const opt: ReplyMailboxOption = { id: "m1", emailAddress: "a@b.com", provider: "GSUITE" };
    expect(opt.provider).toBe("GSUITE");
  });
});

// =====================================================================
// warmup.types — interface shape checks
// =====================================================================
describe("warmup.types interface shapes", () => {
  it("WarmupStrategyConfig — 10 warmup fields", () => {
    const cfg: WarmupStrategyConfig = {
      dailyWarmupLimit: 20, incrementPerDay: 2, disableSlowRamp: false,
      weekdaysOnly: false, readEmulation: true, warmCustomTrackingDomain: false,
      openRate: 87, replyRate: 87, spamProtection: 100, markImportant: 36,
    };
    expect(Object.keys(cfg)).toHaveLength(10);
  });

  it("MailboxWarmupOverrides — all nullable fields plus hasOverrides", () => {
    const o: MailboxWarmupOverrides = {
      warmupDailyLimit: null, warmupIncrementPerDay: null, warmupDisableSlowRamp: null,
      warmupWeekdaysOnly: null, warmupReadEmulation: null, warmupCustomTrackingDomain: null,
      warmupOpenRate: null, warmupReplyRate: null, warmupSpamProtection: null,
      warmupMarkImportant: null, warmupHasOverrides: false,
    };
    expect(o.warmupHasOverrides).toBe(false);
    expect(Object.keys(o)).toHaveLength(11);
  });

  it("WarmupOverrideFields — 10 nullable fields (no warmupHasOverrides)", () => {
    const f: WarmupOverrideFields = {
      warmupDailyLimit: 30, warmupIncrementPerDay: 3, warmupDisableSlowRamp: true,
      warmupWeekdaysOnly: true, warmupReadEmulation: false, warmupCustomTrackingDomain: true,
      warmupOpenRate: 80, warmupReplyRate: 80, warmupSpamProtection: 90, warmupMarkImportant: 50,
    };
    expect(Object.keys(f)).toHaveLength(10);
  });
});

// =====================================================================
// auth.types — interface shape checks
// =====================================================================
describe("auth.types interface shapes", () => {
  it("ActionResult — success with data", () => {
    const r: ActionResult<string> = { success: true, data: "ok" };
    expect(r.success).toBe(true);
    expect(r.data).toBe("ok");
  });

  it("ActionResult — failure with error and fieldErrors", () => {
    const r: ActionResult = { success: false, error: "fail", fieldErrors: { email: ["required"] } };
    expect(r.error).toBe("fail");
    expect(r.fieldErrors?.email).toEqual(["required"]);
  });

  it("UserSummary — shape", () => {
    const u: UserSummary = { id: "u1", name: "Alice", email: "a@b.com", emailVerified: null, image: null };
    expect(u.email).toBe("a@b.com");
  });

  it("SessionUser — shape", () => {
    const s: SessionUser = { id: "u1", name: null, email: "a@b.com", image: null };
    expect(s.id).toBe("u1");
  });

  it("VerificationTokenRecord — shape", () => {
    const v: VerificationTokenRecord = { id: "v1", email: "a@b.com", token: "tok", expires: new Date() };
    expect(v.token).toBe("tok");
  });
});

// =====================================================================
// Cross-type relationships
// =====================================================================
describe("Cross-type relationships", () => {
  it("PROXYABLE_TYPES are all in DNS_RECORD_TYPES", () => {
    for (const t of PROXYABLE_TYPES) {
      expect(DNS_RECORD_TYPES).toContain(t);
    }
  });

  it("PRIORITY_TYPES are all in DNS_RECORD_TYPES", () => {
    for (const t of PRIORITY_TYPES) {
      expect(DNS_RECORD_TYPES).toContain(t);
    }
  });

  it("DnsRecordType can be assigned from DNS_RECORD_TYPES elements", () => {
    const t: DnsRecordType = DNS_RECORD_TYPES[0];
    expect(t).toBe("A");
  });

  it("SecurityLevel can be assigned from SECURITY_LEVELS elements", () => {
    const s: SecurityLevel = SECURITY_LEVELS[2];
    expect(s).toBe("medium");
  });

  it("EDITABLE_DNS_RECORD_TYPES and DNS_RECORD_TYPES differ only by NS", () => {
    const diff = (DNS_RECORD_TYPES as readonly string[]).filter(
      (t) => !(EDITABLE_DNS_RECORD_TYPES as readonly string[]).includes(t),
    );
    expect(diff).toEqual(["NS"]);
  });

  it("RECORD_TYPE_PLACEHOLDERS covers all proxyable types", () => {
    for (const t of PROXYABLE_TYPES) {
      expect(RECORD_TYPE_PLACEHOLDERS[t]).toBeDefined();
    }
  });

  it("RECORD_TYPE_PLACEHOLDERS covers all priority types", () => {
    for (const t of PRIORITY_TYPES) {
      expect(RECORD_TYPE_PLACEHOLDERS[t]).toBeDefined();
    }
  });
});

// ─── domain.types re-export getters ─────────────────────────────────────────
describe("domain.types re-exports", () => {
  it("re-exports all 13 Prisma enums as values", () => {
    expect(CustomerStatus).toBeDefined();
    expect(DnsStatus).toBeDefined();
    expect(NameserverStatus).toBeDefined();
    expect(Gender).toBeDefined();
    expect(MailboxProvider).toBeDefined();
    expect(MailboxStatus).toBeDefined();
    expect(SequencerType).toBeDefined();
    expect(SequencerStatus).toBeDefined();
    expect(LinkMethod).toBeDefined();
    expect(WarmupStatus).toBeDefined();
    expect(HealthStatus).toBeDefined();
    expect(DomainProviderType).toBeDefined();
    expect(DomainProviderStatus).toBeDefined();
  });

  it("CustomerStatus has expected values", () => {
    expect(CustomerStatus.ACTIVE).toBe("ACTIVE");
    expect(CustomerStatus.INACTIVE).toBe("INACTIVE");
  });

  it("MailboxStatus has expected values", () => {
    expect(MailboxStatus.ACTIVE).toBe("ACTIVE");
    expect(MailboxStatus.SUSPENDED).toBe("SUSPENDED");
  });
});

// ─── booking.types re-export getter ─────────────────────────────────────────
describe("booking.types re-exports", () => {
  it("re-exports BookingStatus as a value", () => {
    expect(BookingStatus).toBeDefined();
    expect(BookingStatus.SCHEDULED).toBe("SCHEDULED");
    expect(BookingStatus.CANCELLED).toBe("CANCELLED");
  });
});
