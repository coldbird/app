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
  readonly instantlyLinked: boolean;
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
