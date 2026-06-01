import { FIELD_CATALOG, MAILBOX_EXPORT_FIELDS, type MailboxForExport } from "./field-catalog";

function makeMailbox(overrides: Partial<MailboxForExport> = {}): MailboxForExport {
  return {
    emailAddress: "test@example.com",
    password: "secret",
    provider: "SMTP",
    status: "ACTIVE",
    smtpHost: "smtp.example.com",
    smtpPort: 587,
    smtpUsername: "test@example.com",
    smtpPassword: "smtppass",
    imapHost: "imap.example.com",
    imapPort: 993,
    imapUsername: "test@example.com",
    imapPassword: "imappass",
    appPassword: "apppass",
    warmupDailyLimit: 30,
    warmupIncrementPerDay: 5,
    warmupDisableSlowRamp: null,
    warmupOpenRate: 70,
    warmupReplyRate: 30,
    warmupSpamProtection: 10,
    warmupMarkImportant: 50,
    warmupReadEmulation: true,
    warmupWeekdaysOnly: false,
    domain: { name: "example.com", customer: { name: "Acme" } },
    virtualProfile: { firstName: "John", lastName: "Doe", photoUrl: null },
    warmupStrategy: null,
    ...overrides,
  };
}

describe("field-catalog", () => {
  it("has a descriptor for every declared field", () => {
    for (const field of MAILBOX_EXPORT_FIELDS) {
      expect(FIELD_CATALOG[field]).toBeDefined();
      expect(FIELD_CATALOG[field].key).toBe(field);
    }
  });

  it("every descriptor has a non-empty label", () => {
    for (const field of MAILBOX_EXPORT_FIELDS) {
      expect(FIELD_CATALOG[field].label.length).toBeGreaterThan(0);
    }
  });

  it("every descriptor has at least one synonym", () => {
    for (const field of MAILBOX_EXPORT_FIELDS) {
      expect(FIELD_CATALOG[field].synonyms.length).toBeGreaterThan(0);
    }
  });

  it("marks password field as sensitive", () => {
    expect(FIELD_CATALOG.password.sensitive).toBe(true);
  });

  it("non-sensitive fields are not marked sensitive", () => {
    const nonSensitive = ["emailAddress", "smtpHost", "domain", "customer"];
    for (const field of nonSensitive) {
      expect(FIELD_CATALOG[field as keyof typeof FIELD_CATALOG].sensitive).toBe(false);
    }
  });

  it("every render function returns a string", () => {
    const m = makeMailbox();
    for (const field of MAILBOX_EXPORT_FIELDS) {
      const result = FIELD_CATALOG[field].render(m);
      expect(typeof result).toBe("string");
    }
  });

  it("render returns empty string for null values", () => {
    const m = makeMailbox({
      password: null,
      smtpHost: null,
      smtpPort: null,
      smtpPassword: null,
      imapHost: null,
      appPassword: null,
      warmupDailyLimit: null,
      warmupReadEmulation: null,
      warmupWeekdaysOnly: null,
    });
    expect(FIELD_CATALOG.password.render(m)).toBe("");
    expect(FIELD_CATALOG.smtpHost.render(m)).toBe("");
    expect(FIELD_CATALOG.smtpPort.render(m)).toBe("");
    expect(FIELD_CATALOG.warmupDailyLimit.render(m)).toBe("");
    expect(FIELD_CATALOG.warmupReadEmulation.render(m)).toBe("");
  });

  it("password auto-detects: SMTP provider uses smtpPassword", () => {
    const m = makeMailbox({ provider: "SMTP", smtpPassword: "smtp-pw", appPassword: "app-pw" });
    expect(FIELD_CATALOG.password.render(m)).toBe("smtp-pw");
  });

  it("password auto-detects: COLD_INFRA provider uses smtpPassword", () => {
    const m = makeMailbox({ provider: "COLD_INFRA", smtpPassword: "cold-pw", appPassword: "app-pw" });
    expect(FIELD_CATALOG.password.render(m)).toBe("cold-pw");
  });

  it("password auto-detects: GSUITE provider uses appPassword", () => {
    const m = makeMailbox({ provider: "GSUITE", smtpPassword: "smtp-pw", appPassword: "app-pw" });
    expect(FIELD_CATALOG.password.render(m)).toBe("app-pw");
  });

  it("password auto-detects: MICROSOFT365 provider uses appPassword", () => {
    const m = makeMailbox({ provider: "MICROSOFT365", smtpPassword: "smtp-pw", appPassword: "app-pw" });
    expect(FIELD_CATALOG.password.render(m)).toBe("app-pw");
  });

  it("displayName concatenates first and last name", () => {
    const m = makeMailbox({
      virtualProfile: { firstName: "Jane", lastName: "Smith", photoUrl: null },
    });
    expect(FIELD_CATALOG.displayName.render(m)).toBe("Jane Smith");
  });

  it("domain renders domain.name", () => {
    const m = makeMailbox({
      domain: { name: "test.io", customer: { name: "C" } },
    });
    expect(FIELD_CATALOG.domain.render(m)).toBe("test.io");
  });

  it("customer renders domain.customer.name", () => {
    const m = makeMailbox({
      domain: { name: "test.io", customer: { name: "MyCorp" } },
    });
    expect(FIELD_CATALOG.customer.render(m)).toBe("MyCorp");
  });

  it("smtpSsl always returns 'true'", () => {
    const m = makeMailbox();
    expect(FIELD_CATALOG.smtpSsl.render(m)).toBe("true");
  });

  it("imapSsl always returns 'true'", () => {
    const m = makeMailbox();
    expect(FIELD_CATALOG.imapSsl.render(m)).toBe("true");
  });

  it("warmupReadEmulation returns 'true'/'false' for non-null", () => {
    expect(FIELD_CATALOG.warmupReadEmulation.render(makeMailbox({ warmupReadEmulation: true }))).toBe("true");
    expect(FIELD_CATALOG.warmupReadEmulation.render(makeMailbox({ warmupReadEmulation: false }))).toBe("false");
  });
});
