// Domain-related TypeScript types and interfaces
// Re-export enums from Prisma-generated source (single source of truth)

export {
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
  BookingStatus,
} from "@/prisma/enums";

export type {
  CustomerStatus as CustomerStatusType,
  DnsStatus as DnsStatusType,
  NameserverStatus as NameserverStatusType,
  Gender as GenderType,
  MailboxProvider as MailboxProviderType,
  MailboxStatus as MailboxStatusType,
  SequencerType as SequencerTypeType,
  SequencerStatus as SequencerStatusType,
  LinkMethod as LinkMethodType,
  WarmupStatus as WarmupStatusType,
  HealthStatus as HealthStatusType,
  DomainProviderType as DomainProviderTypeType,
  DomainProviderStatus as DomainProviderStatusType,
  BookingStatus as BookingStatusType,
} from "@/prisma/enums";

// ─── Backward-compatible aliases ────────────────────────────────────────────
// Keep these so existing imports like `CUSTOMER_STATUS.ACTIVE` still work.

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
  BookingStatus,
} from "@/prisma/enums";

export const CUSTOMER_STATUS = CustomerStatus;
export const DNS_STATUS = DnsStatus;
export const NAMESERVER_STATUS = NameserverStatus;
export const GENDER = Gender;
export const MAILBOX_PROVIDER = MailboxProvider;
export const MAILBOX_STATUS = MailboxStatus;
export const SEQUENCER_TYPE = SequencerType;
export const SEQUENCER_STATUS = SequencerStatus;
export const LINK_METHOD = LinkMethod;
export const WARMUP_STATUS = WarmupStatus;
export const HEALTH_STATUS = HealthStatus;
export const DOMAIN_PROVIDER_TYPE = DomainProviderType;
export const DOMAIN_PROVIDER_STATUS = DomainProviderStatus;
export const BOOKING_STATUS = BookingStatus;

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
  readonly nameserverStatus: NameserverStatus;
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
  readonly gender: Gender | null;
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

export interface DomainProviderSummary {
  readonly id: string;
  readonly name: string;
  readonly type: DomainProviderType;
  readonly status: DomainProviderStatus;
  readonly lastValidatedAt: Date | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}
