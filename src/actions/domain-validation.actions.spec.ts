/**
 * Domain Validation Actions Tests
 *
 * Tests for validateDomainExistsAction — DNS resolution checks.
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("dns/promises", () => ({
  resolveNs: jest.fn<any>(),
  resolve: jest.fn<any>(),
}));

import dns from "dns/promises";
import { validateDomainExistsAction } from "@/actions/domain-validation.actions";

beforeEach(() => {
  jest.clearAllMocks();
});

describe("validateDomainExistsAction", () => {
  it("should return valid when NS records resolve", async () => {
    (dns.resolveNs as jest.Mock<any>).mockResolvedValue(["ns1.example.com"]);

    const result = await validateDomainExistsAction("example.com");

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ valid: true });
    expect(dns.resolveNs).toHaveBeenCalledWith("example.com");
  });

  it("should return valid via fallback resolve when NS fails", async () => {
    (dns.resolveNs as jest.Mock<any>).mockRejectedValue(new Error("ENOTFOUND"));
    (dns.resolve as jest.Mock<any>).mockResolvedValue(["1.2.3.4"]);

    const result = await validateDomainExistsAction("example.com");

    expect(result.success).toBe(true);
    expect(result.data).toEqual({ valid: true });
    expect(dns.resolve).toHaveBeenCalledWith("example.com");
  });

  it("should fail for invalid domain format", async () => {
    const result = await validateDomainExistsAction("not a domain");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid domain format.");
    expect(dns.resolveNs).not.toHaveBeenCalled();
  });

  it("should fail when both NS and fallback DNS lookups fail", async () => {
    (dns.resolveNs as jest.Mock<any>).mockRejectedValue(new Error("ENOTFOUND"));
    (dns.resolve as jest.Mock<any>).mockRejectedValue(new Error("ENOTFOUND"));

    const result = await validateDomainExistsAction("nonexistent.xyz");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Domain does not exist or has no DNS records.");
  });

  it("should fail for empty domain string", async () => {
    const result = await validateDomainExistsAction("   ");

    expect(result.success).toBe(false);
    expect(result.error).toBe("Invalid domain format.");
  });

  it("should clean and normalize domain input", async () => {
    (dns.resolveNs as jest.Mock<any>).mockResolvedValue(["ns1.example.com"]);

    const result = await validateDomainExistsAction("  HTTPS://Example.COM/path  ");

    expect(result.success).toBe(true);
    expect(dns.resolveNs).toHaveBeenCalledWith("example.com");
  });
});
