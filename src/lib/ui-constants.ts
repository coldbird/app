// UI constants — shared visual configuration for components
// Single source of truth for status colors, provider config, gender options, etc.

import {
  type CustomerStatus,
  type MailboxStatus,
  type MailboxProvider,
  type DnsStatus,
  type NameserverStatus,
  type SequencerType,
  type SequencerStatus,
  type WarmupStatus,
  type DomainProviderType,
  type DomainProviderStatus,
} from "@/prisma/enums";

/** Mailbox status visual configuration */
export const MAILBOX_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  PENDING: { color: "text-yellow-600", bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/20", label: "Pending" },
  CREATED: { color: "text-blue-600", bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20", label: "Created" },
  ACTIVE: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Active" },
  WARMING: { color: "text-orange-600", bg: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/20", label: "Warming" },
  PAUSED: { color: "text-gray-500", bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Paused" },
  SUSPENDED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Suspended" },
  DISABLED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Disabled" },
  DISCONNECTED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Disconnected" },
} satisfies Record<MailboxStatus, { color: string; bg: string; label: string }>;

/** Mailbox status values as an array for iteration */
export const MAILBOX_STATUS_OPTIONS = ["PENDING", "CREATED", "ACTIVE", "WARMING", "PAUSED", "SUSPENDED", "DISABLED", "DISCONNECTED"] as const;

/** Mailbox provider visual configuration */
export const MAILBOX_PROVIDER_CONFIG: Record<string, { icon: string; label: string }> = {
  GSUITE: { icon: "G", label: "Google Workspace" },
  MICROSOFT365: { icon: "M", label: "Microsoft 365" },
  SMTP: { icon: "S", label: "SMTP" },
  COLD_INFRA: { icon: "C", label: "coldInfra" },
} satisfies Record<MailboxProvider, { icon: string; label: string }>;

/** Mailbox provider values as an array for iteration */
export const MAILBOX_PROVIDER_OPTIONS = ["GSUITE", "MICROSOFT365", "SMTP", "COLD_INFRA"] as const;

/** DNS status badge variant mapping */
export const DNS_STATUS_VARIANT: Record<string, "default" | "destructive" | "secondary"> = {
  VERIFIED: "default",
  FAILED: "destructive",
  PENDING: "secondary",
} satisfies Record<DnsStatus, "default" | "destructive" | "secondary">;

/** DNS status visual configuration for domain filters */
export const DNS_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  PENDING: { color: "text-yellow-600", bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/20", label: "Pending" },
  VERIFIED: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Verified" },
  FAILED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Failed" },
} satisfies Record<DnsStatus, { color: string; bg: string; label: string }>;

/** DNS status values for iteration */
export const DNS_STATUS_OPTIONS = ["PENDING", "VERIFIED", "FAILED"] as const;

/** Nameserver status visual configuration */
export const NS_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  PENDING: { color: "text-yellow-600", bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/20", label: "Pending" },
  NS_ASSIGNED: { color: "text-blue-600", bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20", label: "NS Assigned" },
  NS_VERIFIED: { color: "text-cyan-600", bg: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/20", label: "NS Verified" },
  ACTIVE: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Active" },
  FAILED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Failed" },
} satisfies Record<NameserverStatus, { color: string; bg: string; label: string }>;

/** Nameserver status values for iteration */
export const NS_STATUS_OPTIONS = ["PENDING", "NS_ASSIGNED", "NS_VERIFIED", "ACTIVE", "FAILED"] as const;

/** Gender dropdown options */
export const GENDER_OPTIONS = [
  { value: "MALE", label: "Male" },
  { value: "FEMALE", label: "Female" },
  { value: "OTHER", label: "Other" },
] as const;

/** Gender visual configuration for filter badges */
export const GENDER_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  MALE: { color: "text-blue-600", bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20", label: "Male" },
  FEMALE: { color: "text-pink-600", bg: "bg-pink-500/15 text-pink-700 dark:text-pink-400 border-pink-500/20", label: "Female" },
  OTHER: { color: "text-purple-600", bg: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/20", label: "Other" },
};

/** Gender values for iteration */
export const GENDER_VALUES = ["MALE", "FEMALE", "OTHER"] as const;

/** Customer status dropdown options */
export const CUSTOMER_STATUS_OPTIONS = [
  { value: "ACTIVE", label: "Active" },
  { value: "INACTIVE", label: "Inactive" },
] as const;

/** Customer status visual configuration */
export const CUSTOMER_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  ACTIVE: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Active" },
  INACTIVE: { color: "text-gray-500", bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Inactive" },
} satisfies Record<CustomerStatus, { color: string; bg: string; label: string }>;

/** Customer status values as an array for iteration */
export const CUSTOMER_STATUS_VALUES = ["ACTIVE", "INACTIVE"] as const;

/** Sequencer type visual configuration */
export const SEQUENCER_TYPE_CONFIG: Record<string, { icon: string; label: string; color: string; bg: string }> = {
  INSTANTLY: { icon: "⚡", label: "Instantly", color: "text-blue-600", bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20" },
  SMARTLEAD: { icon: "🧠", label: "Smartlead", color: "text-purple-600", bg: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/20" },
  PLUSVIBE: { icon: "✨", label: "PlusVibe", color: "text-pink-600", bg: "bg-pink-500/15 text-pink-700 dark:text-pink-400 border-pink-500/20" },
  EMAIL_BISON: { icon: "🦬", label: "Email Bison", color: "text-amber-600", bg: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20" },
} satisfies Record<SequencerType, { icon: string; label: string; color: string; bg: string }>;

/** Sequencer type values for iteration */
export const SEQUENCER_TYPE_OPTIONS = ["INSTANTLY", "SMARTLEAD", "PLUSVIBE", "EMAIL_BISON"] as const;

/** Get human-readable label for a sequencer type (e.g. "INSTANTLY" → "Instantly") */
export function formatSequencerType(type: string): string {
  return SEQUENCER_TYPE_CONFIG[type]?.label ?? type;
}

/** Sequencer status visual configuration */
export const SEQUENCER_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  ACTIVE: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Active" },
  INVALID: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Invalid" },
  DISABLED: { color: "text-gray-500", bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Disabled" },
} satisfies Record<SequencerStatus, { color: string; bg: string; label: string }>;

/** Sequencer status values for iteration */
export const SEQUENCER_STATUS_OPTIONS = ["ACTIVE", "INVALID", "DISABLED"] as const;

/** Warmup status visual configuration */
export const WARMUP_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  PENDING: { color: "text-yellow-600", bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/20", label: "Pending" },
  WARMING: { color: "text-orange-600", bg: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/20", label: "Warming" },
  WARMED: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Warmed" },
  PAUSED: { color: "text-gray-500", bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Paused" },
  FAILED: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Failed" },
} satisfies Record<WarmupStatus, { color: string; bg: string; label: string }>;

/** Warmup status values for iteration */
export const WARMUP_STATUS_OPTIONS = ["PENDING", "WARMING", "WARMED", "PAUSED", "FAILED"] as const;

/** Domain provider type visual configuration */
export const DOMAIN_PROVIDER_TYPE_CONFIG: Record<string, { icon: string; label: string; color: string; bg: string }> = {
  GODADDY: { icon: "🌐", label: "GoDaddy", color: "text-teal-600", bg: "bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/20" },
} satisfies Record<DomainProviderType, { icon: string; label: string; color: string; bg: string }>;

/** Domain provider type values for iteration */
export const DOMAIN_PROVIDER_TYPE_OPTIONS = ["GODADDY"] as const;

/** Domain provider status visual configuration */
export const DOMAIN_PROVIDER_STATUS_CONFIG: Record<string, { color: string; bg: string; label: string }> = {
  ACTIVE: { color: "text-green-600", bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Active" },
  INVALID: { color: "text-red-600", bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Invalid" },
  DISABLED: { color: "text-gray-500", bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Disabled" },
} satisfies Record<DomainProviderStatus, { color: string; bg: string; label: string }>;

/** Domain provider status values for iteration */
export const DOMAIN_PROVIDER_STATUS_OPTIONS = ["ACTIVE", "INVALID", "DISABLED"] as const;

/** DNS record type badge visual configuration */
export const DNS_RECORD_TYPE_CONFIG: Record<string, { bg: string; label: string }> = {
  A: { bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20", label: "A" },
  AAAA: { bg: "bg-blue-500/15 text-blue-700 dark:text-blue-400 border-blue-500/20", label: "AAAA" },
  CNAME: { bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "CNAME" },
  MX: { bg: "bg-purple-500/15 text-purple-700 dark:text-purple-400 border-purple-500/20", label: "MX" },
  TXT: { bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "TXT" },
  NS: { bg: "bg-amber-500/15 text-amber-700 dark:text-amber-400 border-amber-500/20", label: "NS" },
  SRV: { bg: "bg-pink-500/15 text-pink-700 dark:text-pink-400 border-pink-500/20", label: "SRV" },
  CAA: { bg: "bg-teal-500/15 text-teal-700 dark:text-teal-400 border-teal-500/20", label: "CAA" },
  PTR: { bg: "bg-indigo-500/15 text-indigo-700 dark:text-indigo-400 border-indigo-500/20", label: "PTR" },
  DS: { bg: "bg-rose-500/15 text-rose-700 dark:text-rose-400 border-rose-500/20", label: "DS" },
  HTTPS: { bg: "bg-cyan-500/15 text-cyan-700 dark:text-cyan-400 border-cyan-500/20", label: "HTTPS" },
};

/** Security level labels and styling */
export const SECURITY_LEVEL_CONFIG: Record<string, { bg: string; label: string }> = {
  under_attack: { bg: "bg-red-500/15 text-red-700 dark:text-red-400 border-red-500/20", label: "Under Attack" },
  high: { bg: "bg-orange-500/15 text-orange-700 dark:text-orange-400 border-orange-500/20", label: "High" },
  medium: { bg: "bg-yellow-500/15 text-yellow-700 dark:text-yellow-400 border-yellow-500/20", label: "Medium" },
  low: { bg: "bg-green-500/15 text-green-700 dark:text-green-400 border-green-500/20", label: "Low" },
  essentially_off: { bg: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/20", label: "Essentially Off" },
};
