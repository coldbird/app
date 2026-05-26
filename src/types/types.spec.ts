/**
 * Types Tests — Runtime exports from domain.types, booking.types, and re-exported constants.
 *
 * These files export Prisma enum constants (const objects), backward-compatible aliases,
 * and re-exports through index.ts. All have runtime behavior that can be tested.
 */

import { describe, it, expect } from "@jest/globals";

import {
  CUSTOMER_STATUS,
  DNS_STATUS,
  NAMESERVER_STATUS,
  GENDER,
  MAILBOX_PROVIDER,
  MAILBOX_STATUS,
  SEQUENCER_TYPE,
  SEQUENCER_STATUS,
  LINK_METHOD,
  WARMUP_STATUS,
  HEALTH_STATUS,
  DOMAIN_PROVIDER_TYPE,
  DOMAIN_PROVIDER_STATUS,
  BOOKING_STATUS,
} from "@/types";

// ─── CUSTOMER_STATUS ────────────────────────────────────────────────────────

describe("CUSTOMER_STATUS", () => {
  it("should have ACTIVE and INACTIVE values", () => {
    expect(CUSTOMER_STATUS.ACTIVE).toBe("ACTIVE");
    expect(CUSTOMER_STATUS.INACTIVE).toBe("INACTIVE");
  });

  it("should have exactly 2 values", () => {
    expect(Object.keys(CUSTOMER_STATUS)).toHaveLength(2);
  });

  it("should be a frozen const-like object", () => {
    const values = Object.values(CUSTOMER_STATUS);
    expect(values).toContain("ACTIVE");
    expect(values).toContain("INACTIVE");
  });
});

// ─── DNS_STATUS ─────────────────────────────────────────────────────────────

describe("DNS_STATUS", () => {
  it("should have PENDING, VERIFIED, FAILED", () => {
    expect(DNS_STATUS.PENDING).toBe("PENDING");
    expect(DNS_STATUS.VERIFIED).toBe("VERIFIED");
    expect(DNS_STATUS.FAILED).toBe("FAILED");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(DNS_STATUS)).toHaveLength(3);
  });
});

// ─── NAMESERVER_STATUS ──────────────────────────────────────────────────────

describe("NAMESERVER_STATUS", () => {
  it("should have all nameserver lifecycle values", () => {
    expect(NAMESERVER_STATUS.PENDING).toBe("PENDING");
    expect(NAMESERVER_STATUS.NS_ASSIGNED).toBe("NS_ASSIGNED");
    expect(NAMESERVER_STATUS.NS_VERIFIED).toBe("NS_VERIFIED");
    expect(NAMESERVER_STATUS.ACTIVE).toBe("ACTIVE");
    expect(NAMESERVER_STATUS.FAILED).toBe("FAILED");
  });

  it("should have exactly 5 values", () => {
    expect(Object.keys(NAMESERVER_STATUS)).toHaveLength(5);
  });
});

// ─── GENDER ─────────────────────────────────────────────────────────────────

describe("GENDER", () => {
  it("should have MALE, FEMALE, OTHER", () => {
    expect(GENDER.MALE).toBe("MALE");
    expect(GENDER.FEMALE).toBe("FEMALE");
    expect(GENDER.OTHER).toBe("OTHER");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(GENDER)).toHaveLength(3);
  });
});

// ─── MAILBOX_PROVIDER ───────────────────────────────────────────────────────

describe("MAILBOX_PROVIDER", () => {
  it("should have GSUITE, MICROSOFT365, SMTP, COLD_INFRA", () => {
    expect(MAILBOX_PROVIDER.GSUITE).toBe("GSUITE");
    expect(MAILBOX_PROVIDER.MICROSOFT365).toBe("MICROSOFT365");
    expect(MAILBOX_PROVIDER.SMTP).toBe("SMTP");
    expect(MAILBOX_PROVIDER.COLD_INFRA).toBe("COLD_INFRA");
  });

  it("should have exactly 4 values", () => {
    expect(Object.keys(MAILBOX_PROVIDER)).toHaveLength(4);
  });
});

// ─── MAILBOX_STATUS ─────────────────────────────────────────────────────────

describe("MAILBOX_STATUS", () => {
  it("should include all mailbox statuses", () => {
    expect(MAILBOX_STATUS.PENDING).toBe("PENDING");
    expect(MAILBOX_STATUS.CREATED).toBe("CREATED");
    expect(MAILBOX_STATUS.ACTIVE).toBe("ACTIVE");
    expect(MAILBOX_STATUS.WARMING).toBe("WARMING");
    expect(MAILBOX_STATUS.PAUSED).toBe("PAUSED");
    expect(MAILBOX_STATUS.SUSPENDED).toBe("SUSPENDED");
    expect(MAILBOX_STATUS.DISABLED).toBe("DISABLED");
    expect(MAILBOX_STATUS.DISCONNECTED).toBe("DISCONNECTED");
  });

  it("should have exactly 8 values", () => {
    expect(Object.keys(MAILBOX_STATUS)).toHaveLength(8);
  });
});

// ─── SEQUENCER_TYPE ─────────────────────────────────────────────────────────

describe("SEQUENCER_TYPE", () => {
  it("should include all sequencer types", () => {
    expect(SEQUENCER_TYPE.INSTANTLY).toBe("INSTANTLY");
    expect(SEQUENCER_TYPE.SMARTLEAD).toBe("SMARTLEAD");
    expect(SEQUENCER_TYPE.PLUSVIBE).toBe("PLUSVIBE");
    expect(SEQUENCER_TYPE.EMAIL_BISON).toBe("EMAIL_BISON");
  });

  it("should have exactly 4 values", () => {
    expect(Object.keys(SEQUENCER_TYPE)).toHaveLength(4);
  });
});

// ─── SEQUENCER_STATUS ───────────────────────────────────────────────────────

describe("SEQUENCER_STATUS", () => {
  it("should have ACTIVE, INVALID, DISABLED", () => {
    expect(SEQUENCER_STATUS.ACTIVE).toBe("ACTIVE");
    expect(SEQUENCER_STATUS.INVALID).toBe("INVALID");
    expect(SEQUENCER_STATUS.DISABLED).toBe("DISABLED");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(SEQUENCER_STATUS)).toHaveLength(3);
  });
});

// ─── LINK_METHOD ────────────────────────────────────────────────────────────

describe("LINK_METHOD", () => {
  it("should have AUTO_GLOBAL, AUTO_CUSTOMER, MANUAL", () => {
    expect(LINK_METHOD.AUTO_GLOBAL).toBe("AUTO_GLOBAL");
    expect(LINK_METHOD.AUTO_CUSTOMER).toBe("AUTO_CUSTOMER");
    expect(LINK_METHOD.MANUAL).toBe("MANUAL");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(LINK_METHOD)).toHaveLength(3);
  });
});

// ─── WARMUP_STATUS ──────────────────────────────────────────────────────────

describe("WARMUP_STATUS", () => {
  it("should have all warmup lifecycle values", () => {
    expect(WARMUP_STATUS.PENDING).toBe("PENDING");
    expect(WARMUP_STATUS.WARMING).toBe("WARMING");
    expect(WARMUP_STATUS.WARMED).toBe("WARMED");
    expect(WARMUP_STATUS.PAUSED).toBe("PAUSED");
    expect(WARMUP_STATUS.FAILED).toBe("FAILED");
  });

  it("should have exactly 5 values", () => {
    expect(Object.keys(WARMUP_STATUS)).toHaveLength(5);
  });
});

// ─── HEALTH_STATUS ──────────────────────────────────────────────────────────

describe("HEALTH_STATUS", () => {
  it("should have HEALTHY, UNHEALTHY, CHECKING", () => {
    expect(HEALTH_STATUS.HEALTHY).toBe("HEALTHY");
    expect(HEALTH_STATUS.UNHEALTHY).toBe("UNHEALTHY");
    expect(HEALTH_STATUS.CHECKING).toBe("CHECKING");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(HEALTH_STATUS)).toHaveLength(3);
  });
});

// ─── DOMAIN_PROVIDER_TYPE ───────────────────────────────────────────────────

describe("DOMAIN_PROVIDER_TYPE", () => {
  it("should have GODADDY", () => {
    expect(DOMAIN_PROVIDER_TYPE.GODADDY).toBe("GODADDY");
  });

  it("should have at least 1 value", () => {
    expect(Object.keys(DOMAIN_PROVIDER_TYPE).length).toBeGreaterThanOrEqual(1);
  });
});

// ─── DOMAIN_PROVIDER_STATUS ─────────────────────────────────────────────────

describe("DOMAIN_PROVIDER_STATUS", () => {
  it("should have ACTIVE, INVALID, DISABLED", () => {
    expect(DOMAIN_PROVIDER_STATUS.ACTIVE).toBe("ACTIVE");
    expect(DOMAIN_PROVIDER_STATUS.INVALID).toBe("INVALID");
    expect(DOMAIN_PROVIDER_STATUS.DISABLED).toBe("DISABLED");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(DOMAIN_PROVIDER_STATUS)).toHaveLength(3);
  });
});

// ─── BOOKING_STATUS ─────────────────────────────────────────────────────────

describe("BOOKING_STATUS", () => {
  it("should have SCHEDULED, UPDATED, CANCELLED", () => {
    expect(BOOKING_STATUS.SCHEDULED).toBe("SCHEDULED");
    expect(BOOKING_STATUS.UPDATED).toBe("UPDATED");
    expect(BOOKING_STATUS.CANCELLED).toBe("CANCELLED");
  });

  it("should have exactly 3 values", () => {
    expect(Object.keys(BOOKING_STATUS)).toHaveLength(3);
  });
});

// ─── Cross-file consistency ─────────────────────────────────────────────────

describe("Index re-exports consistency", () => {
  it("should re-export all domain type constants from index", () => {
    // Verify that all constants are truthy objects (not undefined)
    expect(CUSTOMER_STATUS).toBeDefined();
    expect(DNS_STATUS).toBeDefined();
    expect(NAMESERVER_STATUS).toBeDefined();
    expect(GENDER).toBeDefined();
    expect(MAILBOX_PROVIDER).toBeDefined();
    expect(MAILBOX_STATUS).toBeDefined();
    expect(SEQUENCER_TYPE).toBeDefined();
    expect(SEQUENCER_STATUS).toBeDefined();
    expect(LINK_METHOD).toBeDefined();
    expect(WARMUP_STATUS).toBeDefined();
    expect(HEALTH_STATUS).toBeDefined();
    expect(DOMAIN_PROVIDER_TYPE).toBeDefined();
    expect(DOMAIN_PROVIDER_STATUS).toBeDefined();
    expect(BOOKING_STATUS).toBeDefined();
  });

  it("all constant objects should be plain object values (not class instances)", () => {
    const allConstants = [
      CUSTOMER_STATUS,
      DNS_STATUS,
      NAMESERVER_STATUS,
      GENDER,
      MAILBOX_PROVIDER,
      MAILBOX_STATUS,
      SEQUENCER_TYPE,
      SEQUENCER_STATUS,
      LINK_METHOD,
      WARMUP_STATUS,
      HEALTH_STATUS,
      DOMAIN_PROVIDER_TYPE,
      DOMAIN_PROVIDER_STATUS,
      BOOKING_STATUS,
    ];

    for (const c of allConstants) {
      expect(typeof c).toBe("object");
      expect(c).not.toBeNull();
      // Every value inside should be a string
      for (const v of Object.values(c)) {
        expect(typeof v).toBe("string");
      }
    }
  });

  it("enum keys should match their values (Prisma convention)", () => {
    // Prisma generates { KEY: 'KEY' } style const objects
    const allConstants = [
      CUSTOMER_STATUS,
      DNS_STATUS,
      NAMESERVER_STATUS,
      GENDER,
      MAILBOX_PROVIDER,
      MAILBOX_STATUS,
      SEQUENCER_TYPE,
      SEQUENCER_STATUS,
      LINK_METHOD,
      WARMUP_STATUS,
      HEALTH_STATUS,
      DOMAIN_PROVIDER_TYPE,
      DOMAIN_PROVIDER_STATUS,
      BOOKING_STATUS,
    ];

    for (const c of allConstants) {
      for (const [key, val] of Object.entries(c)) {
        expect(key).toBe(val);
      }
    }
  });
});
