// UI-specific types shared across components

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
  readonly provider: string;
  readonly status: string;
  readonly domainId: string;
  readonly virtualProfileId: string;
  readonly instantlyLinked: boolean;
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

/** Customer row used in customer list views */
export interface CustomerRow {
  readonly id: string;
  readonly name: string;
  readonly email: string;
  readonly phone: string | null;
  readonly primaryDomain: string | null;
  readonly notes: string | null;
  readonly status: string;
  readonly createdAt: string;
  readonly _count: { readonly domains: number; readonly virtualProfiles: number };
  readonly domains: { readonly _count: { readonly mailboxes: number } }[];
}
