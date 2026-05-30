/**
 * Resolve Mail Config Tests — IMAP and SMTP config resolution
 */

import { describe, it, expect, jest } from "@jest/globals";

jest.mock("@/lib/mail-server-config", () => ({
  PROVIDER_MAIL_CONFIG: {
    GSUITE: { smtpHost: "smtp.gmail.com", smtpPort: 587, imapHost: "imap.gmail.com", imapPort: 993 },
    MICROSOFT365: { smtpHost: "smtp.office365.com", smtpPort: 587, imapHost: "outlook.office365.com", imapPort: 993 },
    SMTP: { smtpHost: "smtp.coldbirds.com", smtpPort: 587, imapHost: "imap.coldbirds.com", imapPort: 993 },
  },
  getMailPassword: jest.fn<any>((provider: string, password: string | null, appPassword: string | null) => {
    if (provider === "GSUITE") return appPassword;
    return password;
  }),
}));

import { resolveImapConfig, resolveSmtpConfig } from "./resolve-mail-config";

const baseMailbox = {
  emailAddress: "user@example.com",
  provider: "GSUITE",
  password: null,
  appPassword: "app-pass-123",
  imapHost: null,
  imapPort: null,
  imapUsername: null,
  smtpHost: null,
  smtpPort: null,
  smtpUsername: null,
  smtpPassword: null,
};

describe("resolveImapConfig", () => {
  it("should use provider defaults when no overrides set", () => {
    const config = resolveImapConfig(baseMailbox);
    expect(config).toEqual({
      host: "imap.gmail.com",
      port: 993,
      user: "user@example.com",
      pass: "app-pass-123",
      secure: true,
    });
  });

  it("should use per-mailbox override host and port", () => {
    const config = resolveImapConfig({
      ...baseMailbox,
      imapHost: "custom-imap.example.com",
      imapPort: 995,
    });
    expect(config?.host).toBe("custom-imap.example.com");
    expect(config?.port).toBe(995);
  });

  it("should use per-mailbox override username", () => {
    const config = resolveImapConfig({
      ...baseMailbox,
      imapUsername: "custom-user",
    });
    expect(config?.user).toBe("custom-user");
  });

  it("should use password field when appPassword is null (non-GSUITE provider)", () => {
    const config = resolveImapConfig({
      ...baseMailbox,
      provider: "SMTP",
      appPassword: null,
      password: "direct-pass",
    });
    expect(config?.pass).toBe("direct-pass");
  });

  it("should return null when no host can be resolved", () => {
    const config = resolveImapConfig({
      ...baseMailbox,
      provider: "UNKNOWN",
    });
    expect(config).toBeNull();
  });

  it("should return null when no password can be resolved", () => {
    const config = resolveImapConfig({
      ...baseMailbox,
      appPassword: null,
      password: null,
    });
    expect(config).toBeNull();
  });

  it("should set secure true for port 993", () => {
    const config = resolveImapConfig(baseMailbox);
    expect(config?.secure).toBe(true);
  });

  it("should set secure false for non-993 port", () => {
    const config = resolveImapConfig({
      ...baseMailbox,
      imapPort: 143,
    });
    expect(config?.secure).toBe(false);
  });
});

describe("resolveSmtpConfig", () => {
  it("should use provider defaults when no overrides set", () => {
    const config = resolveSmtpConfig(baseMailbox);
    expect(config).toEqual({
      host: "smtp.gmail.com",
      port: 587,
      user: "user@example.com",
      pass: "app-pass-123",
      secure: false,
    });
  });

  it("should use per-mailbox override host and port", () => {
    const config = resolveSmtpConfig({
      ...baseMailbox,
      smtpHost: "custom-smtp.example.com",
      smtpPort: 465,
    });
    expect(config?.host).toBe("custom-smtp.example.com");
    expect(config?.port).toBe(465);
  });

  it("should use per-mailbox override username", () => {
    const config = resolveSmtpConfig({
      ...baseMailbox,
      smtpUsername: "smtp-user",
    });
    expect(config?.user).toBe("smtp-user");
  });

  it("should use per-mailbox override password", () => {
    const config = resolveSmtpConfig({
      ...baseMailbox,
      smtpPassword: "smtp-pass",
    });
    expect(config?.pass).toBe("smtp-pass");
  });

  it("should return null when no host can be resolved", () => {
    const config = resolveSmtpConfig({
      ...baseMailbox,
      provider: "UNKNOWN",
    });
    expect(config).toBeNull();
  });

  it("should return null when no password can be resolved", () => {
    const config = resolveSmtpConfig({
      ...baseMailbox,
      appPassword: null,
      password: null,
    });
    expect(config).toBeNull();
  });

  it("should use MICROSOFT365 provider defaults", () => {
    const config = resolveSmtpConfig({
      ...baseMailbox,
      provider: "MICROSOFT365",
      password: "ms-pass",
    });
    expect(config?.host).toBe("smtp.office365.com");
    expect(config?.pass).toBe("ms-pass");
  });
});

// ─── M365 OAuth paths ─────────────────────────────────────────────────────────

const m365Mailbox = {
  ...baseMailbox,
  provider: "MICROSOFT365",
  password: "basic-pass",
  appPassword: null,
  oauthAccessToken: "oauth-token-abc",
};

describe("resolveImapConfig — M365 OAuth", () => {
  it("should return accessToken and empty pass when OAuth token is present", () => {
    const config = resolveImapConfig(m365Mailbox);
    expect(config).toEqual({
      host: "outlook.office365.com",
      port: 993,
      user: "user@example.com",
      pass: "",
      secure: true,
      accessToken: "oauth-token-abc",
    });
  });

  it("should fall through to password path when oauthAccessToken is null", () => {
    const config = resolveImapConfig({ ...m365Mailbox, oauthAccessToken: null });
    expect(config?.accessToken).toBeUndefined();
    expect(config?.pass).toBe("basic-pass");
  });

  it("should fall through to password path when oauthAccessToken is undefined", () => {
    const { oauthAccessToken: _omit, ...withoutToken } = m365Mailbox;
    const config = resolveImapConfig(withoutToken);
    expect(config?.accessToken).toBeUndefined();
    expect(config?.pass).toBe("basic-pass");
  });
});

describe("resolveSmtpConfig — M365 OAuth", () => {
  it("should return accessToken and empty pass when OAuth token is present", () => {
    const config = resolveSmtpConfig(m365Mailbox);
    expect(config).toEqual({
      host: "smtp.office365.com",
      port: 587,
      user: "user@example.com",
      pass: "",
      secure: false,
      accessToken: "oauth-token-abc",
    });
  });

  it("should fall through to password path when oauthAccessToken is null", () => {
    const config = resolveSmtpConfig({ ...m365Mailbox, oauthAccessToken: null });
    expect(config?.accessToken).toBeUndefined();
    expect(config?.pass).toBe("basic-pass");
  });
});
