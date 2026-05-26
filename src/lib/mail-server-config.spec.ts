/**
 * Mail Server Config Tests — provider defaults and password resolution
 */

import { describe, it, expect } from "@jest/globals";
import { PROVIDER_MAIL_CONFIG, getMailPassword } from "./mail-server-config";

describe("PROVIDER_MAIL_CONFIG", () => {
  it("should have GSUITE config", () => {
    expect(PROVIDER_MAIL_CONFIG.GSUITE).toEqual({
      smtpHost: "smtp.gmail.com",
      smtpPort: 587,
      imapHost: "imap.gmail.com",
      imapPort: 993,
    });
  });

  it("should have MICROSOFT365 config", () => {
    expect(PROVIDER_MAIL_CONFIG.MICROSOFT365).toEqual({
      smtpHost: "smtp.office365.com",
      smtpPort: 587,
      imapHost: "outlook.office365.com",
      imapPort: 993,
    });
  });

  it("should have SMTP config", () => {
    expect(PROVIDER_MAIL_CONFIG.SMTP).toEqual({
      smtpHost: "smtp.coldbirds.com",
      smtpPort: 587,
      imapHost: "imap.coldbirds.com",
      imapPort: 993,
    });
  });
});

describe("getMailPassword", () => {
  it("should return appPassword for GSUITE", () => {
    expect(getMailPassword("GSUITE", "regular-pass", "app-pass")).toBe("app-pass");
  });

  it("should return null for GSUITE when appPassword is null", () => {
    expect(getMailPassword("GSUITE", "regular-pass", null)).toBeNull();
  });

  it("should return mailboxPassword for MICROSOFT365", () => {
    expect(getMailPassword("MICROSOFT365", "regular-pass", "app-pass")).toBe("regular-pass");
  });

  it("should return mailboxPassword for SMTP", () => {
    expect(getMailPassword("SMTP", "regular-pass", null)).toBe("regular-pass");
  });

  it("should return null for MICROSOFT365 when password is null", () => {
    expect(getMailPassword("MICROSOFT365", null, "app-pass")).toBeNull();
  });

  it("should return mailboxPassword for unknown providers", () => {
    expect(getMailPassword("UNKNOWN", "pass", "app")).toBe("pass");
  });

  it("should return imapPassword for COLD_INFRA when present", () => {
    expect(
      getMailPassword("COLD_INFRA", "user-pw", null, "stalwart-imap-pw"),
    ).toBe("stalwart-imap-pw");
  });

  it("should fall back to mailboxPassword for COLD_INFRA when imapPassword is missing", () => {
    expect(getMailPassword("COLD_INFRA", "user-pw", null, null)).toBe("user-pw");
  });
});
