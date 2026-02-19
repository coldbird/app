/**
 * Typed factory functions for building mock Prisma model objects.
 *
 * Usage:
 *   const mailbox = buildMailbox({ emailAddress: "test@example.com" });
 *
 * Every factory returns a plain object with sensible defaults.
 * Pass a partial override to customize individual fields.
 */

/* ── Helpers ──────────────────────────────────────────────────────────────── */

let counter = 0;

/** Generate a unique cuid-like string for test IDs */
function nextId(): string {
  counter += 1;
  return `test_id_${counter}`;
}

function pastDate(): Date {
  return new Date("2026-01-01T00:00:00.000Z");
}

function now(): Date {
  return new Date("2026-02-19T00:00:00.000Z");
}

/* ── Customer ─────────────────────────────────────────────────────────────── */

interface CustomerFactory {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly notes: string | null;
  readonly status: string;
  readonly isPrimaryDomain: boolean;
  readonly userId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

export function buildCustomer(overrides: Partial<CustomerFactory> = {}): CustomerFactory {
  return {
    id: nextId(),
    name: "Test Customer",
    email: "customer@example.com",
    phone: "+1234567890",
    notes: null,
    status: "ACTIVE",
    isPrimaryDomain: false,
    userId: "user_1",
    createdAt: pastDate(),
    updatedAt: now(),
    deletedAt: null,
    ...overrides,
  };
}

/* ── Domain ───────────────────────────────────────────────────────────────── */

interface DomainFactory {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
  readonly cloudflareZoneId: string | null;
  readonly dnsStatus: string;
  readonly nameserverStatus: string;
  readonly assignedNameservers: string[];
  readonly spfConfigured: boolean;
  readonly dkimConfigured: boolean;
  readonly dmarcConfigured: boolean;
  readonly isDegraded: boolean;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

export function buildDomain(overrides: Partial<DomainFactory> = {}): DomainFactory {
  return {
    id: nextId(),
    name: "example.com",
    customerId: "customer_1",
    cloudflareZoneId: null,
    dnsStatus: "PENDING",
    nameserverStatus: "PENDING",
    assignedNameservers: [],
    spfConfigured: false,
    dkimConfigured: false,
    dmarcConfigured: false,
    isDegraded: false,
    createdAt: pastDate(),
    updatedAt: now(),
    deletedAt: null,
    ...overrides,
  };
}

/* ── Mailbox ──────────────────────────────────────────────────────────────── */

interface MailboxFactory {
  readonly id: string;
  readonly emailAddress: string;
  readonly password: string;
  readonly provider: string;
  readonly status: string;
  readonly domainId: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly imapHost: string | null;
  readonly imapPort: number | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly isDegraded: boolean;
  readonly warmupStatus: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly deletedAt: Date | null;
}

export function buildMailbox(overrides: Partial<MailboxFactory> = {}): MailboxFactory {
  return {
    id: nextId(),
    emailAddress: "mailbox@example.com",
    password: "secure-password-123",
    provider: "GSUITE",
    status: "PENDING_SETUP",
    domainId: "domain_1",
    firstName: "John",
    lastName: "Doe",
    imapHost: null,
    imapPort: null,
    smtpHost: null,
    smtpPort: null,
    isDegraded: false,
    warmupStatus: "NOT_STARTED",
    createdAt: pastDate(),
    updatedAt: now(),
    deletedAt: null,
    ...overrides,
  };
}

/* ── Sequencer ────────────────────────────────────────────────────────────── */

interface SequencerFactory {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly apiKey: string;
  readonly status: string;
  readonly autoConnect: boolean;
  readonly userId: string;
  readonly customerId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export function buildSequencer(overrides: Partial<SequencerFactory> = {}): SequencerFactory {
  return {
    id: nextId(),
    name: "Test Sequencer",
    type: "INSTANTLY",
    apiKey: "test-api-key-123",
    status: "ACTIVE",
    autoConnect: true,
    userId: "user_1",
    customerId: null,
    createdAt: pastDate(),
    updatedAt: now(),
    ...overrides,
  };
}

/* ── Warmup Strategy ──────────────────────────────────────────────────────── */

interface WarmupStrategyFactory {
  readonly id: string;
  readonly name: string;
  readonly dailyLimit: number;
  readonly incrementPerDay: number;
  readonly openRate: number;
  readonly spamProtection: number;
  readonly markImportant: number;
  readonly weekdaysOnly: boolean;
  readonly readEmulation: boolean;
  readonly userId: string;
  readonly customerId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export function buildWarmupStrategy(overrides: Partial<WarmupStrategyFactory> = {}): WarmupStrategyFactory {
  return {
    id: nextId(),
    name: "Default Strategy",
    dailyLimit: 20,
    incrementPerDay: 2,
    openRate: 87,
    spamProtection: 100,
    markImportant: 36,
    weekdaysOnly: false,
    readEmulation: true,
    userId: "user_1",
    customerId: null,
    createdAt: pastDate(),
    updatedAt: now(),
    ...overrides,
  };
}

/* ── Virtual Profile ──────────────────────────────────────────────────────── */

interface VirtualProfileFactory {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly gender: string;
  readonly photoUrl: string | null;
  readonly customerId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export function buildVirtualProfile(overrides: Partial<VirtualProfileFactory> = {}): VirtualProfileFactory {
  return {
    id: nextId(),
    firstName: "Jane",
    lastName: "Smith",
    gender: "FEMALE",
    photoUrl: null,
    customerId: "customer_1",
    createdAt: pastDate(),
    updatedAt: now(),
    ...overrides,
  };
}

/* ── Booking ──────────────────────────────────────────────────────────────── */

interface BookingFactory {
  readonly id: string;
  readonly subject: string;
  readonly message: string | null;
  readonly meetLink: string | null;
  readonly startTime: Date;
  readonly endTime: Date;
  readonly timezone: string;
  readonly duration: number;
  readonly status: string;
  readonly icsUid: string;
  readonly sequence: number;
  readonly mailboxId: string;
  readonly userId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export function buildBooking(overrides: Partial<BookingFactory> = {}): BookingFactory {
  return {
    id: nextId(),
    subject: "Test Meeting",
    message: null,
    meetLink: null,
    startTime: new Date("2026-02-20T10:00:00.000Z"),
    endTime: new Date("2026-02-20T10:30:00.000Z"),
    timezone: "America/New_York",
    duration: 30,
    status: "SCHEDULED",
    icsUid: `booking-${Date.now()}@coldbirds`,
    sequence: 0,
    mailboxId: "mailbox_1",
    userId: "user_1",
    createdAt: pastDate(),
    updatedAt: now(),
    ...overrides,
  };
}

/* ── Health Settings ──────────────────────────────────────────────────────── */

interface HealthSettingsFactory {
  readonly id: string;
  readonly autoSuspend: boolean;
  readonly inboxRateThreshold: number;
  readonly domainDegradationRatio: number;
  readonly userId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export function buildHealthSettings(overrides: Partial<HealthSettingsFactory> = {}): HealthSettingsFactory {
  return {
    id: nextId(),
    autoSuspend: false,
    inboxRateThreshold: 0.9,
    domainDegradationRatio: 0.75,
    userId: "user_1",
    createdAt: pastDate(),
    updatedAt: now(),
    ...overrides,
  };
}

/* ── ActionResult helpers ─────────────────────────────────────────────────── */

interface SuccessResult<T> {
  readonly success: true;
  readonly data: T;
}

interface ErrorResult {
  readonly success: false;
  readonly error: string;
  readonly fieldErrors?: Record<string, string[]>;
}

export function buildSuccessResult<T>(data: T): SuccessResult<T> {
  return { success: true, data };
}

export function buildErrorResult(error: string, fieldErrors?: Record<string, string[]>): ErrorResult {
  return { success: false, error, ...(fieldErrors ? { fieldErrors } : {}) };
}

/* ── Reset counter (call in beforeEach if needed) ─────────────────────────── */

export function resetFactoryCounter(): void {
  counter = 0;
}
