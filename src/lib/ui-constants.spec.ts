/**
 * UI Constants Tests — formatSequencerType and config maps
 */

import { describe, it, expect } from "@jest/globals";
import {
  formatSequencerType,
  MAILBOX_STATUS_CONFIG,
  MAILBOX_PROVIDER_CONFIG,
  DNS_STATUS_VARIANT,
  DNS_STATUS_CONFIG,
  NS_STATUS_CONFIG,
  GENDER_OPTIONS,
  CUSTOMER_STATUS_CONFIG,
  SEQUENCER_TYPE_CONFIG,
  SEQUENCER_STATUS_CONFIG,
  WARMUP_STATUS_CONFIG,
  DOMAIN_PROVIDER_TYPE_CONFIG,
  DOMAIN_PROVIDER_STATUS_CONFIG,
  DNS_RECORD_TYPE_CONFIG,
  SECURITY_LEVEL_CONFIG,
  MAILBOX_STATUS_OPTIONS,
  MAILBOX_PROVIDER_OPTIONS,
} from "./ui-constants";

describe("formatSequencerType", () => {
  it("should return label for known type", () => {
    expect(formatSequencerType("INSTANTLY")).toBe("Instantly");
    expect(formatSequencerType("SMARTLEAD")).toBe("Smartlead");
    expect(formatSequencerType("PLUSVIBE")).toBe("PlusVibe");
    expect(formatSequencerType("EMAIL_BISON")).toBe("Email Bison");
  });

  it("should return input string for unknown type", () => {
    expect(formatSequencerType("UNKNOWN")).toBe("UNKNOWN");
  });

  it("should return empty string for empty input", () => {
    expect(formatSequencerType("")).toBe("");
  });
});

describe("Config map completeness", () => {
  it("MAILBOX_STATUS_CONFIG should have all status keys", () => {
    const keys = Object.keys(MAILBOX_STATUS_CONFIG);
    expect(keys).toContain("PENDING");
    expect(keys).toContain("CREATED");
    expect(keys).toContain("ACTIVE");
    expect(keys).toContain("WARMING");
    expect(keys).toContain("PAUSED");
    expect(keys).toContain("SUSPENDED");
    expect(keys).toContain("DISABLED");
    expect(keys).toContain("DISCONNECTED");
    expect(keys).toHaveLength(8);
  });

  it("MAILBOX_STATUS_OPTIONS should match config keys", () => {
    expect([...MAILBOX_STATUS_OPTIONS]).toEqual(Object.keys(MAILBOX_STATUS_CONFIG));
  });

  it("MAILBOX_PROVIDER_CONFIG should have all providers", () => {
    expect(Object.keys(MAILBOX_PROVIDER_CONFIG)).toEqual(["GSUITE", "MICROSOFT365", "SMTP", "COLD_INFRA"]);
  });

  it("MAILBOX_PROVIDER_OPTIONS should match config keys", () => {
    expect([...MAILBOX_PROVIDER_OPTIONS]).toEqual(Object.keys(MAILBOX_PROVIDER_CONFIG));
  });

  it("DNS_STATUS_VARIANT should map to valid badge variants", () => {
    for (const val of Object.values(DNS_STATUS_VARIANT)) {
      expect(["default", "destructive", "secondary"]).toContain(val);
    }
  });

  it("DNS_STATUS_CONFIG should have PENDING, VERIFIED, FAILED", () => {
    expect(Object.keys(DNS_STATUS_CONFIG)).toEqual(["PENDING", "VERIFIED", "FAILED"]);
  });

  it("NS_STATUS_CONFIG should have 5 statuses", () => {
    expect(Object.keys(NS_STATUS_CONFIG)).toHaveLength(5);
  });

  it("GENDER_OPTIONS should have 3 genders", () => {
    expect(GENDER_OPTIONS).toHaveLength(3);
    expect(GENDER_OPTIONS.map(g => g.value)).toEqual(["MALE", "FEMALE", "OTHER"]);
  });

  it("CUSTOMER_STATUS_CONFIG should have ACTIVE and INACTIVE", () => {
    expect(Object.keys(CUSTOMER_STATUS_CONFIG)).toEqual(["ACTIVE", "INACTIVE"]);
  });

  it("SEQUENCER_TYPE_CONFIG should have 4 types", () => {
    expect(Object.keys(SEQUENCER_TYPE_CONFIG)).toEqual(["INSTANTLY", "SMARTLEAD", "PLUSVIBE", "EMAIL_BISON"]);
  });

  it("SEQUENCER_STATUS_CONFIG should have 3 statuses", () => {
    expect(Object.keys(SEQUENCER_STATUS_CONFIG)).toEqual(["ACTIVE", "INVALID", "DISABLED"]);
  });

  it("WARMUP_STATUS_CONFIG should have 5 statuses", () => {
    expect(Object.keys(WARMUP_STATUS_CONFIG)).toHaveLength(5);
  });

  it("DOMAIN_PROVIDER_TYPE_CONFIG should have GODADDY", () => {
    expect(Object.keys(DOMAIN_PROVIDER_TYPE_CONFIG)).toEqual(["GODADDY"]);
  });

  it("DOMAIN_PROVIDER_STATUS_CONFIG should have 3 statuses", () => {
    expect(Object.keys(DOMAIN_PROVIDER_STATUS_CONFIG)).toEqual(["ACTIVE", "INVALID", "DISABLED"]);
  });

  it("DNS_RECORD_TYPE_CONFIG should cover common record types", () => {
    const keys = Object.keys(DNS_RECORD_TYPE_CONFIG);
    expect(keys).toContain("A");
    expect(keys).toContain("CNAME");
    expect(keys).toContain("MX");
    expect(keys).toContain("TXT");
    expect(keys).toContain("NS");
  });

  it("SECURITY_LEVEL_CONFIG should have 5 levels", () => {
    expect(Object.keys(SECURITY_LEVEL_CONFIG)).toHaveLength(5);
    expect(Object.keys(SECURITY_LEVEL_CONFIG)).toContain("under_attack");
  });

  it("all config entries should have required visual properties", () => {
    for (const entry of Object.values(MAILBOX_STATUS_CONFIG)) {
      expect(entry).toHaveProperty("color");
      expect(entry).toHaveProperty("bg");
      expect(entry).toHaveProperty("label");
    }
  });
});
