// Domain-related TypeScript types and interfaces

// ─── Enums as const ─────────────────────────────────────────────────────────

export const CUSTOMER_STATUS = {
  ACTIVE: "ACTIVE",
  INACTIVE: "INACTIVE",
} as const;
export type CustomerStatus = (typeof CUSTOMER_STATUS)[keyof typeof CUSTOMER_STATUS];

export const DNS_STATUS = {
  PENDING: "PENDING",
  VERIFIED: "VERIFIED",
  FAILED: "FAILED",
} as const;
export type DnsStatus = (typeof DNS_STATUS)[keyof typeof DNS_STATUS];

export const NAMESERVER_STATUS = {
  PENDING: "PENDING",
  NS_ASSIGNED: "NS_ASSIGNED",
  NS_VERIFIED: "NS_VERIFIED",
  ACTIVE: "ACTIVE",
  FAILED: "FAILED",
} as const;
export type NameserverStatus = (typeof NAMESERVER_STATUS)[keyof typeof NAMESERVER_STATUS];

export const GENDER = {
  MALE: "MALE",
  FEMALE: "FEMALE",
  OTHER: "OTHER",
} as const;
export type Gender = (typeof GENDER)[keyof typeof GENDER];

export const MAILBOX_PROVIDER = {
  GSUITE: "GSUITE",
  MICROSOFT365: "MICROSOFT365",
  SMTP: "SMTP",
} as const;
export type MailboxProvider = (typeof MAILBOX_PROVIDER)[keyof typeof MAILBOX_PROVIDER];

export const MAILBOX_STATUS = {
  PENDING: "PENDING",
  CREATED: "CREATED",
  ACTIVE: "ACTIVE",
  WARMING: "WARMING",
  PAUSED: "PAUSED",
  DISABLED: "DISABLED",
} as const;
export type MailboxStatus = (typeof MAILBOX_STATUS)[keyof typeof MAILBOX_STATUS];

export const SEQUENCER_TYPE = {
  INSTANTLY: "INSTANTLY",
  SMARTLEAD: "SMARTLEAD",
  PLUSVIBE: "PLUSVIBE",
  EMAIL_BISON: "EMAIL_BISON",
} as const;
export type SequencerType = (typeof SEQUENCER_TYPE)[keyof typeof SEQUENCER_TYPE];

export const SEQUENCER_STATUS = {
  ACTIVE: "ACTIVE",
  INVALID: "INVALID",
  DISABLED: "DISABLED",
} as const;
export type SequencerStatus = (typeof SEQUENCER_STATUS)[keyof typeof SEQUENCER_STATUS];

export const LINK_METHOD = {
  AUTO_GLOBAL: "AUTO_GLOBAL",
  AUTO_CUSTOMER: "AUTO_CUSTOMER",
  MANUAL: "MANUAL",
} as const;
export type LinkMethod = (typeof LINK_METHOD)[keyof typeof LINK_METHOD];

export const WARMUP_STATUS = {
  PENDING: "PENDING",
  WARMING: "WARMING",
  WARMED: "WARMED",
  PAUSED: "PAUSED",
  FAILED: "FAILED",
} as const;
export type WarmupStatus = (typeof WARMUP_STATUS)[keyof typeof WARMUP_STATUS];

// ─── Domain Interfaces ──────────────────────────────────────────────────────

export interface CustomerSummary {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly notes: string | null;
  readonly status: CustomerStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly _count: {
    readonly domains: number;
    readonly virtualProfiles: number;
  };
}

export interface CustomerDetail extends Omit<CustomerSummary, "_count"> {
  readonly domains: DomainSummary[];
  readonly virtualProfiles: VirtualProfileSummary[];
}

export interface DomainSummary {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
  readonly dnsStatus: DnsStatus;
  readonly nameserverStatus: string;
  readonly assignedNameservers: string[];
  readonly spfConfigured: boolean;
  readonly dkimConfigured: boolean;
  readonly dmarcConfigured: boolean;
  readonly cloudflareZoneId: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly _count: {
    readonly mailboxes: number;
  };
}

export interface DomainDetail extends Omit<DomainSummary, "_count"> {
  readonly customer: { readonly id: string; readonly name: string };
  readonly mailboxes: MailboxSummary[];
}

export interface VirtualProfileSummary {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly photoUrl: string | null;
  readonly gender: string | null;
  readonly age: number | null;
  readonly customerId: string;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly _count: {
    readonly mailboxes: number;
  };
}

export interface MailboxSummary {
  readonly id: string;
  readonly emailAddress: string;
  readonly provider: MailboxProvider;
  readonly status: MailboxStatus;
  readonly domainId: string;
  readonly virtualProfileId: string;
  readonly warmupStrategyId: string | null;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly domain: { readonly id: string; readonly name: string };
  readonly virtualProfile: {
    readonly id: string;
    readonly firstName: string;
    readonly lastName: string;
  };
}

export interface SequencerSummary {
  readonly id: string;
  readonly name: string;
  readonly type: SequencerType;
  readonly isGlobal: boolean;
  readonly customerId: string | null;
  readonly defaultDomain: string | null;
  readonly status: SequencerStatus;
  readonly lastValidatedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly _count: { readonly sequencerMailboxes: number };
}

export interface WarmupStrategySummary {
  readonly id: string;
  readonly name: string;
  readonly isDefault: boolean;
  readonly customerId: string | null;
  readonly initialDays: number;
  readonly initialDailyLimit: number;
  readonly initialIncreasePerDay: boolean;
  readonly postInitialDailyLimit: number;
  readonly postInitialIncreasePerDay: boolean;
  readonly weekdaysOnly: boolean;
  readonly readEmulation: boolean;
  readonly warmCustomTrackingDomain: boolean;
  readonly openRate: number;
  readonly spamProtection: number;
  readonly markImportant: number;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface SequencerMailboxSummary {
  readonly id: string;
  readonly sequencerId: string;
  readonly mailboxId: string;
  readonly linkMethod: LinkMethod;
  readonly providerAccountId: string | null;
  readonly warmupStatus: WarmupStatus;
  readonly warmupStartedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
