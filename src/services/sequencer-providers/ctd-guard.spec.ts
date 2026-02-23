import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockFindDomainByName = jest.fn<any>();
const mockCreateCloudflareDnsRecord = jest.fn<any>();

jest.mock("@/repositories/domain.repository", () => ({
  findDomainByName: mockFindDomainByName,
}));

jest.mock("@/services/cloudflare-dns.service", () => ({
  createCloudflareDnsRecord: mockCreateCloudflareDnsRecord,
}));

import {
  guardCtdConfig,
  enforceCtdConfig,
  extractEmailDomain,
} from "./ctd-guard";
import type { SequencerProvider } from "./types";

const provider = {
  trackingSubdomain: "coldbirds-instantly",
  trackingCnameTarget: "prox.itrackly.com",
} as SequencerProvider;

const configWithCtd = {
  warmCustomTrackingDomain: true,
  dailyWarmupLimit: 30,
  incrementPerDay: 2,
  disableSlowRamp: false,
  weekdaysOnly: false,
  readEmulation: true,
  openRate: 80,
  replyRate: 80,
  spamProtection: 90,
  markImportant: 30,
};

const configWithoutCtd = {
  ...configWithCtd,
  warmCustomTrackingDomain: false,
};

describe("extractEmailDomain", () => {
  it("extracts domain from a valid email", () => {
    expect(extractEmailDomain("user@example.com")).toBe("example.com");
  });

  it("returns empty string when no @ present", () => {
    expect(extractEmailDomain("no-at")).toBe("");
  });

  it("returns empty string for empty input", () => {
    expect(extractEmailDomain("")).toBe("");
  });
});

describe("guardCtdConfig", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns config unchanged when CTD is disabled", async () => {
    const result = await guardCtdConfig(
      configWithoutCtd,
      provider,
      "example.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(false);
    expect(mockFindDomainByName).not.toHaveBeenCalled();
  });

  it("returns config with CTD on when domain found and CNAME created", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "guard-success.com",
      cloudflareZoneId: "zone-123",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({ success: true });

    const result = await guardCtdConfig(
      configWithCtd,
      provider,
      "guard-success.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(true);
    expect(result.message).toBeDefined();
    expect(mockFindDomainByName).toHaveBeenCalledWith("guard-success.com");
    expect(mockCreateCloudflareDnsRecord).toHaveBeenCalledWith(
      "zone-123",
      expect.objectContaining({
        type: "CNAME",
        name: "coldbirds-instantly.guard-success.com",
        content: "prox.itrackly.com",
      }),
    );
  });

  it("succeeds when CNAME already exists (conflict error)", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "conflict.com",
      cloudflareZoneId: "zone-123",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({
      success: false,
      error: "Record already exists (81057)",
    });

    const result = await guardCtdConfig(
      configWithCtd,
      provider,
      "conflict.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(true);
  });

  it("forces CTD off when domain not found in DB", async () => {
    mockFindDomainByName.mockResolvedValue(null);

    const result = await guardCtdConfig(
      configWithCtd,
      provider,
      "unknown.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(false);
    expect(result.message).toBeDefined();
  });

  it("forces CTD off when domain exists but has no cloudflareZoneId", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "nozone.com",
      cloudflareZoneId: null,
    });

    const result = await guardCtdConfig(
      configWithCtd,
      provider,
      "nozone.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(false);
    expect(mockCreateCloudflareDnsRecord).not.toHaveBeenCalled();
  });

  it("succeeds when CNAME error matches code 81058", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "code58.com",
      cloudflareZoneId: "zone-123",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({
      success: false,
      error: "API error 81058: record conflict",
    });

    const result = await guardCtdConfig(
      configWithCtd,
      provider,
      "code58.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(true);
  });

  it("succeeds when CNAME error contains 'already exists' without numeric code", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "dup.com",
      cloudflareZoneId: "zone-123",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({
      success: false,
      error: "Record already exists",
    });

    const result = await guardCtdConfig(
      configWithCtd,
      provider,
      "dup.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(true);
  });

  it("forces CTD off when CNAME creation fails with non-conflict error", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "fail.com",
      cloudflareZoneId: "zone-456",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({
      success: false,
      error: "API rate limit exceeded",
    });

    const result = await guardCtdConfig(configWithCtd, provider, "fail.com");

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(false);
    expect(result.message).toBeDefined();
  });

  it("skips CNAME creation on second call for same domain (cache)", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "cached.com",
      cloudflareZoneId: "zone-789",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({ success: true });

    await guardCtdConfig(configWithCtd, provider, "cached.com");
    const createCallCount = mockCreateCloudflareDnsRecord.mock.calls.length;

    await guardCtdConfig(configWithCtd, provider, "cached.com");

    // Second call should not trigger another CNAME creation
    expect(mockCreateCloudflareDnsRecord).toHaveBeenCalledTimes(
      createCallCount,
    );
  });
});

describe("enforceCtdConfig", () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it("returns config unchanged when CTD is disabled", async () => {
    const result = await enforceCtdConfig(
      configWithoutCtd,
      provider,
      "example.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(false);
    expect(mockFindDomainByName).not.toHaveBeenCalled();
  });

  it("returns config when CTD on and CNAME succeeds", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "enforce.com",
      cloudflareZoneId: "zone-abc",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({ success: true });

    const result = await enforceCtdConfig(
      configWithCtd,
      provider,
      "enforce.com",
    );

    expect(result.success).toBe(true);
    expect(result.data?.warmCustomTrackingDomain).toBe(true);
  });

  it("returns error when domain not found", async () => {
    mockFindDomainByName.mockResolvedValue(null);

    const result = await enforceCtdConfig(
      configWithCtd,
      provider,
      "missing.com",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("returns error when CNAME creation fails with non-conflict error", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "errordomain.com",
      cloudflareZoneId: "zone-err",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({
      success: false,
      error: "Server error",
    });

    const result = await enforceCtdConfig(
      configWithCtd,
      provider,
      "errordomain.com",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });

  it("returns error when CNAME creation fails with no error detail (undefined error)", async () => {
    mockFindDomainByName.mockResolvedValue({
      id: "dom-1",
      name: "nodetail.com",
      cloudflareZoneId: "zone-nodetail",
    });
    mockCreateCloudflareDnsRecord.mockResolvedValue({
      success: false,
    });

    const result = await enforceCtdConfig(
      configWithCtd,
      provider,
      "nodetail.com",
    );

    expect(result.success).toBe(false);
    expect(result.error).toBeDefined();
  });
});
