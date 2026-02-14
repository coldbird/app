// DNS Record types for Cloudflare DNS management

// ─── DNS Record ─────────────────────────────────────────────────────────────

export interface DnsRecord {
  readonly id: string;
  readonly type: string;
  readonly name: string;
  readonly content: string;
  readonly ttl: number;
  readonly proxied: boolean;
  readonly priority?: number;
  readonly locked?: boolean;
}

// ─── Supported Record Types ─────────────────────────────────────────────────

export const DNS_RECORD_TYPES = [
  "A",
  "AAAA",
  "CAA",
  "CERT",
  "CNAME",
  "DNSKEY",
  "DS",
  "HTTPS",
  "LOC",
  "MX",
  "NAPTR",
  "NS",
  "PTR",
  "SMIMEA",
  "SRV",
  "SSHFP",
  "SVCB",
  "TLSA",
  "TXT",
  "URI",
] as const;

export type DnsRecordType = (typeof DNS_RECORD_TYPES)[number];

/** Record types that can be created/updated (NS excluded) */
export const EDITABLE_DNS_RECORD_TYPES = DNS_RECORD_TYPES.filter((t) => t !== "NS");

/** Record types that support Cloudflare proxy (orange cloud) */
export const PROXYABLE_TYPES = ["A", "AAAA", "CNAME"] as const;

/** Record types that require a priority field */
export const PRIORITY_TYPES = ["MX", "SRV", "URI"] as const;

// ─── Security Level ─────────────────────────────────────────────────────────

export const SECURITY_LEVELS = [
  "under_attack",
  "high",
  "medium",
  "low",
  "essentially_off",
] as const;

export type SecurityLevel = (typeof SECURITY_LEVELS)[number];

// ─── DNS Edit Session ───────────────────────────────────────────────────────

export interface DnsEditSession {
  readonly active: boolean;
  readonly expiresAt?: string;
}

// ─── TTL Options ────────────────────────────────────────────────────────────

export const TTL_OPTIONS = [
  { value: 1, label: "Auto" },
  { value: 60, label: "1 min" },
  { value: 300, label: "5 min" },
  { value: 1800, label: "30 min" },
  { value: 3600, label: "1 hour" },
  { value: 43200, label: "12 hours" },
  { value: 86400, label: "1 day" },
] as const;

// ─── Content Placeholders per Record Type ───────────────────────────────────

export const RECORD_TYPE_PLACEHOLDERS: Record<string, string> = {
  A: "IPv4 address (e.g. 192.0.2.1)",
  AAAA: "IPv6 address (e.g. 2001:db8::1)",
  CNAME: "Target domain (e.g. example.com)",
  MX: "Mail server (e.g. mail.example.com)",
  TXT: "Text content (e.g. v=spf1 include:...)",
  NS: "Nameserver (e.g. ns1.example.com)",
  SRV: "Target (e.g. 0 5 5060 sip.example.com)",
  CAA: 'Flags tag value (e.g. 0 issue "letsencrypt.org")',
  PTR: "Domain name",
  HTTPS: "Priority target params",
  SVCB: "Priority target params",
  DS: "Key tag algorithm digest-type digest",
  DNSKEY: "Flags protocol algorithm public-key",
  CERT: "Type key-tag algorithm certificate",
  LOC: "Latitude longitude altitude",
  NAPTR: "Order preference flags service regexp replacement",
  SMIMEA: "Usage selector matching certificate",
  SSHFP: "Algorithm fingerprint-type fingerprint",
  TLSA: "Usage selector matching certificate",
  URI: "Target URI",
};
