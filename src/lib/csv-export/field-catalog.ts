/** Mailbox export field catalog — single source of truth for exportable fields. */

// ─── Exportable field names ─────────────────────────────────────────────

export const MAILBOX_EXPORT_FIELDS = [
  "emailAddress",
  "displayName",
  "firstName",
  "lastName",
  "replyToEmail",
  "signatureHtml",
  "password",
  "smtpHost",
  "smtpPort",
  "smtpUsername",
  "smtpPassword",
  "smtpSsl",
  "imapHost",
  "imapPort",
  "imapUsername",
  "imapPassword",
  "imapSsl",
  "provider",
  "domain",
  "customer",
  "status",
  "warmupDailyLimit",
  "warmupIncrementPerDay",
  "warmupDisableSlowRamp",
  "warmupOpenRate",
  "warmupReplyRate",
  "warmupSpamProtection",
  "warmupMarkImportant",
  "warmupReadEmulation",
  "warmupWeekdaysOnly",
  "profileImageBase64",
  "profileImageUrl",
] as const;

export type MailboxExportField = (typeof MAILBOX_EXPORT_FIELDS)[number];

// ─── The shape that render functions receive ────────────────────────────

export interface MailboxForExport {
  readonly emailAddress: string;
  readonly password: string | null;
  readonly provider: string;
  readonly status: string;
  readonly smtpHost: string | null;
  readonly smtpPort: number | null;
  readonly smtpUsername: string | null;
  readonly smtpPassword: string | null;
  readonly imapHost: string | null;
  readonly imapPort: number | null;
  readonly imapUsername: string | null;
  readonly imapPassword: string | null;
  readonly appPassword: string | null;
  readonly warmupDailyLimit: number | null;
  readonly warmupIncrementPerDay: number | null;
  readonly warmupDisableSlowRamp: boolean | null;
  readonly warmupOpenRate: number | null;
  readonly warmupReplyRate: number | null;
  readonly warmupSpamProtection: number | null;
  readonly warmupMarkImportant: number | null;
  readonly warmupReadEmulation: boolean | null;
  readonly warmupWeekdaysOnly: boolean | null;
  readonly domain: { readonly name: string; readonly customer: { readonly name: string } };
  readonly virtualProfile: {
    readonly firstName: string;
    readonly lastName: string;
    readonly photoUrl: string | null;
  };
  readonly warmupStrategy: {
    readonly dailyWarmupLimit: number;
    readonly incrementPerDay: number;
    readonly disableSlowRamp: boolean;
    readonly weekdaysOnly: boolean;
    readonly readEmulation: boolean;
    readonly openRate: number;
    readonly replyRate: number;
    readonly spamProtection: number;
    readonly markImportant: number;
  } | null;
  /** Populated at export time for profileImageBase64 field. */
  _profileImageBase64?: string;
}

// ─── Field descriptor ───────────────────────────────────────────────────

export interface FieldDescriptor {
  readonly key: MailboxExportField;
  readonly label: string;
  readonly sensitive: boolean;
  readonly synonyms: readonly string[];
  readonly render: (m: MailboxForExport) => string;
}

// ─── Helper ─────────────────────────────────────────────────────────────

function str(v: string | number | boolean | null | undefined): string {
  if (v === null || v === undefined) return "";
  return String(v);
}

// ─── Catalog ────────────────────────────────────────────────────────────

export const FIELD_CATALOG: Readonly<Record<MailboxExportField, FieldDescriptor>> = {
  emailAddress: {
    key: "emailAddress",
    label: "Email address",
    sensitive: false,
    synonyms: ["email", "email address", "e-mail", "from", "from email", "email_address", "from_email"],
    render: (m) => m.emailAddress,
  },
  displayName: {
    key: "displayName",
    label: "Display name",
    sensitive: false,
    synonyms: ["display name", "full name", "name", "from_name", "from name", "sender name"],
    render: (m) => `${m.virtualProfile.firstName} ${m.virtualProfile.lastName}`.trim(),
  },
  firstName: {
    key: "firstName",
    label: "First name",
    sensitive: false,
    synonyms: ["first name", "first_name", "given name"],
    render: (m) => m.virtualProfile.firstName,
  },
  lastName: {
    key: "lastName",
    label: "Last name",
    sensitive: false,
    synonyms: ["last name", "last_name", "surname", "family name"],
    render: (m) => m.virtualProfile.lastName,
  },
  replyToEmail: {
    key: "replyToEmail",
    label: "Reply-to email",
    sensitive: false,
    synonyms: ["reply to", "reply_to", "reply to email", "reply_to_email", "replyto", "reply email", "reply_email"],
    render: (m) => m.emailAddress,
  },
  signatureHtml: {
    key: "signatureHtml",
    label: "Signature HTML",
    sensitive: false,
    synonyms: ["signature", "signature html", "signature_html", "html signature", "email signature", "email_signature"],
    render: () => "",
  },
  password: {
    key: "password",
    label: "Password",
    sensitive: true,
    synonyms: [
      "password", "pass", "pwd",
      "app password", "app_password", "application password",
    ],
    render: (m) => {
      // Auto-detect: GSuite/Microsoft365 → appPassword, COLD_INFRA/SMTP → smtpPassword
      const p = m.provider.toUpperCase();
      if (p === "GSUITE" || p === "MICROSOFT365") {
        return str(m.appPassword);
      }
      return str(m.smtpPassword);
    },
  },
  smtpHost: {
    key: "smtpHost",
    label: "SMTP host",
    sensitive: false,
    synonyms: ["smtp host", "smtp_host", "smtp server", "smtp_server", "outgoing server"],
    render: (m) => str(m.smtpHost),
  },
  smtpPort: {
    key: "smtpPort",
    label: "SMTP port",
    sensitive: false,
    synonyms: ["smtp port", "smtp_port", "outgoing port"],
    render: (m) => str(m.smtpPort),
  },
  smtpUsername: {
    key: "smtpUsername",
    label: "SMTP username",
    sensitive: false,
    synonyms: ["smtp username", "smtp_username", "smtp user", "smtp_user", "username", "user"],
    render: (m) => str(m.smtpUsername),
  },
  smtpPassword: {
    key: "smtpPassword",
    label: "SMTP password",
    sensitive: true,
    synonyms: ["smtp password", "smtp_password", "smtp pass", "smtp_pass"],
    render: (m) => {
      const p = m.provider.toUpperCase();
      if (p === "GSUITE" || p === "MICROSOFT365") return str(m.appPassword);
      return str(m.smtpPassword);
    },
  },
  smtpSsl: {
    key: "smtpSsl",
    label: "SMTP SSL",
    sensitive: false,
    synonyms: ["smtp ssl", "smtp_ssl", "ssl", "tls", "smtp_tls", "use ssl", "use_ssl"],
    render: () => "true",
  },
  imapHost: {
    key: "imapHost",
    label: "IMAP host",
    sensitive: false,
    synonyms: ["imap host", "imap_host", "imap server", "imap_server", "incoming server"],
    render: (m) => str(m.imapHost),
  },
  imapPort: {
    key: "imapPort",
    label: "IMAP port",
    sensitive: false,
    synonyms: ["imap port", "imap_port", "incoming port"],
    render: (m) => str(m.imapPort),
  },
  imapUsername: {
    key: "imapUsername",
    label: "IMAP username",
    sensitive: false,
    synonyms: ["imap username", "imap_username", "imap user", "imap_user"],
    render: (m) => str(m.imapUsername),
  },
  imapPassword: {
    key: "imapPassword",
    label: "IMAP password",
    sensitive: true,
    synonyms: ["imap password", "imap_password", "imap pass", "imap_pass"],
    render: (m) => {
      const p = m.provider.toUpperCase();
      if (p === "GSUITE" || p === "MICROSOFT365") return str(m.appPassword);
      return str(m.imapPassword ?? m.smtpPassword);
    },
  },
  imapSsl: {
    key: "imapSsl",
    label: "IMAP SSL",
    sensitive: false,
    synonyms: ["imap ssl", "imap_ssl", "imap tls", "imap_tls"],
    render: () => "true",
  },
  provider: {
    key: "provider",
    label: "Provider",
    sensitive: false,
    synonyms: ["provider", "email provider", "mail provider", "account_type"],
    render: (m) => m.provider,
  },
  domain: {
    key: "domain",
    label: "Domain",
    sensitive: false,
    synonyms: ["domain", "domain name", "domain_name"],
    render: (m) => m.domain.name,
  },
  customer: {
    key: "customer",
    label: "Customer",
    sensitive: false,
    synonyms: ["customer", "client", "company", "organization"],
    render: (m) => m.domain.customer.name,
  },
  status: {
    key: "status",
    label: "Status",
    sensitive: false,
    synonyms: ["status", "state", "account status"],
    render: (m) => m.status,
  },
  warmupDailyLimit: {
    key: "warmupDailyLimit",
    label: "Warmup daily limit",
    sensitive: false,
    synonyms: ["daily limit", "warmup limit", "warmup_limit", "daily_limit", "max_emails_day", "sending_limit", "warmup_daily_limit"],
    render: (m) => str(m.warmupDailyLimit ?? m.warmupStrategy?.dailyWarmupLimit),
  },
  warmupIncrementPerDay: {
    key: "warmupIncrementPerDay",
    label: "Warmup increment/day",
    sensitive: false,
    synonyms: ["increment", "warmup increment", "ramp up", "increase_per_day", "warmup_increment", "warmup increase per day", "warmupIncreasePerDay", "warmup_increase_per_day"],
    render: (m) => str(m.warmupIncrementPerDay ?? m.warmupStrategy?.incrementPerDay),
  },
  warmupDisableSlowRamp: {
    key: "warmupDisableSlowRamp",
    label: "Warmup disable slow ramp",
    sensitive: false,
    synonyms: ["disable slow ramp", "warmup disable slow ramp", "disable_slow_ramp", "warmup_disable_slow_ramp"],
    render: (m) => {
      const v = m.warmupDisableSlowRamp ?? m.warmupStrategy?.disableSlowRamp ?? null;
      return v === null ? "" : v ? "true" : "false";
    },
  },
  warmupOpenRate: {
    key: "warmupOpenRate",
    label: "Warmup open rate %",
    sensitive: false,
    synonyms: ["open rate", "warmup open rate", "open_rate", "target_open_rate", "warmupOpenRatePct", "warmup_open_rate_pct"],
    render: (m) => str(m.warmupOpenRate ?? m.warmupStrategy?.openRate),
  },
  warmupReplyRate: {
    key: "warmupReplyRate",
    label: "Warmup reply rate %",
    sensitive: false,
    synonyms: ["reply rate", "warmup reply rate", "reply_rate", "target_reply_rate", "warmupReplyRatePct", "warmup_reply_rate_pct"],
    render: (m) => str(m.warmupReplyRate ?? m.warmupStrategy?.replyRate),
  },
  warmupSpamProtection: {
    key: "warmupSpamProtection",
    label: "Warmup spam protection %",
    sensitive: false,
    synonyms: ["spam protection", "warmup spam", "spam_protection", "warmupSpamProtectionPct", "warmup_spam_protection_pct"],
    render: (m) => str(m.warmupSpamProtection ?? m.warmupStrategy?.spamProtection),
  },
  warmupMarkImportant: {
    key: "warmupMarkImportant",
    label: "Warmup mark important %",
    sensitive: false,
    synonyms: ["mark important", "important", "mark_important", "warmupMarkImportantPct", "warmup_mark_important_pct"],
    render: (m) => str(m.warmupMarkImportant ?? m.warmupStrategy?.markImportant),
  },
  warmupReadEmulation: {
    key: "warmupReadEmulation",
    label: "Warmup read emulation",
    sensitive: false,
    synonyms: ["read emulation", "warmup read", "read_emulation"],
    render: (m) => {
      const v = m.warmupReadEmulation ?? m.warmupStrategy?.readEmulation ?? null;
      return v === null ? "" : v ? "true" : "false";
    },
  },
  warmupWeekdaysOnly: {
    key: "warmupWeekdaysOnly",
    label: "Warmup weekdays only",
    sensitive: false,
    synonyms: ["weekdays only", "weekdays", "weekdays_only"],
    render: (m) => {
      const v = m.warmupWeekdaysOnly ?? m.warmupStrategy?.weekdaysOnly ?? null;
      return v === null ? "" : v ? "true" : "false";
    },
  },
  profileImageBase64: {
    key: "profileImageBase64",
    label: "Profile image (base64)",
    sensitive: false,
    synonyms: ["profile image", "avatar", "photo", "image base64", "profile_image", "avatar_base64"],
    render: (m) => m._profileImageBase64 ?? "",
  },
  profileImageUrl: {
    key: "profileImageUrl",
    label: "Profile image URL",
    sensitive: false,
    synonyms: ["photo url", "image url", "avatar url", "profile_image_url", "photo_url"],
    render: (m) => str(m.virtualProfile.photoUrl),
  },
};
