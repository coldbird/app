// UI-specific types shared across components
import type { MailboxProvider } from "@/prisma/enums";

/** Lightweight customer option for Select dropdowns */
export interface CustomerOption {
  readonly id: string;
  readonly name: string;
}

/** Lightweight domain option with customer association */
export interface DomainOption {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
  /** null = domain has no active mailboxes yet (free provider choice) */
  readonly mailboxProvider?: MailboxProvider | null;
}

/** Lightweight profile option with customer association */
export interface ProfileOption {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
}

/** Flat mailbox row used in list/table views */
export interface MailboxRow {
  readonly id: string;
  readonly emailAddress: string;
  readonly password: string | null;
  readonly provider: string;
  readonly status: string;
  readonly isAdmin: boolean;
  readonly isSystem: boolean;
  readonly domainId: string;
  readonly virtualProfileId: string;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly createdAt: string;
  readonly domain: { readonly id: string; readonly name: string };
  readonly virtualProfile: {
    readonly id: string;
    readonly firstName: string;
    readonly lastName: string;
    readonly photoUrl: string | null;
  };
  readonly sequencerMailboxes: ReadonlyArray<{
    readonly id: string;
    readonly warmupStatus: string;
    readonly sequencer: {
      readonly id: string;
      readonly name: string;
      readonly type: string;
    };
  }>;
}

/** Domain row used in domain list views */
export interface DomainRow {
  readonly id: string;
  readonly name: string;
  readonly customerId: string;
  readonly dnsStatus: string;
  readonly nameserverStatus: string;
  readonly assignedNameservers: string[];
  readonly spfConfigured: boolean;
  readonly dkimConfigured: boolean;
  readonly dmarcConfigured: boolean;
  readonly cloudflareZoneId: string | null;
  readonly createdAt: string;
  readonly customer: { readonly id: string; readonly name: string };
  readonly _count: { readonly mailboxes: number };
}

/** Profile row used in profile list views */
export interface ProfileRow {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly photoUrl: string | null;
  readonly gender: string | null;
  readonly age: number | null;
  readonly customerId: string;
  readonly createdAt: string;
  readonly customer: { readonly id: string; readonly name: string };
  readonly _count: { readonly mailboxes: number };
}

/** Sequencer row used in sequencer list views */
export interface SequencerRow {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly isGlobal: boolean;
  readonly customerId: string | null;
  readonly defaultDomain: string | null;
  readonly status: string;
  readonly lastValidatedAt: string | null;
  readonly createdAt: string;
  readonly customer: { readonly id: string; readonly name: string } | null;
  readonly _count: { readonly sequencerMailboxes: number };
}

/** Warmup strategy row used in strategy list views */
export interface WarmupStrategyRow {
  readonly id: string;
  readonly name: string;
  readonly isDefault: boolean;
  readonly customerId: string | null;
  readonly dailyWarmupLimit: number;
  readonly incrementPerDay: number;
  readonly disableSlowRamp: boolean;
  readonly weekdaysOnly: boolean;
  readonly readEmulation: boolean;
  readonly warmCustomTrackingDomain: boolean;
  readonly openRate: number;
  readonly replyRate: number;
  readonly spamProtection: number;
  readonly markImportant: number;
  readonly tags: readonly { readonly id: string; readonly label: string }[];
  readonly createdAt: string;
  readonly customer: { readonly id: string; readonly name: string } | null;
}

/** Lightweight sequencer option for Select dropdowns */
export interface SequencerOption {
  readonly id: string;
  readonly name: string;
  readonly type: string;
}

/** Domain provider row used in domain provider list views */
export interface DomainProviderRow {
  readonly id: string;
  readonly name: string;
  readonly type: string;
  readonly status: string;
  readonly apiKey: string;
  readonly lastValidatedAt: string | null;
  readonly createdAt: string;
}

/** Tag provider entry stored in providerIds JSON */
export interface TagProviderEntry {
  readonly sequencerId: string;
  readonly providerName: string;
  readonly providerTagId: string;
}

/** Tag row used in tag list views */
export interface TagRow {
  readonly id: string;
  readonly label: string;
  readonly description: string | null;
  readonly providerIds: readonly TagProviderEntry[];
  readonly createdAt: string;
}

/** Customer row used in customer list views */
export interface CustomerRow {
  readonly id: string;
  readonly name: string;
  readonly email: string | null;
  readonly phone: string | null;
  readonly primaryDomain: string | null;
  readonly notes: string | null;
  readonly status: string;
  readonly createdAt: string;
  readonly _count: { readonly domains: number; readonly virtualProfiles: number };
  readonly domains: { readonly _count: { readonly mailboxes: number } }[];
}
