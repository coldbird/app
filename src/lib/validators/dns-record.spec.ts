/**
 * DNS Record Validators — proxied transform and schema shapes
 */

import { describe, it, expect } from "@jest/globals";
import { createDnsRecordSchema, updateDnsRecordSchema } from "./dns-record";

describe("createDnsRecordSchema", () => {
  const base = { domainId: "dom-1", type: "A", name: "test.com", content: "1.2.3.4", ttl: 300 };

  it("transforms boolean true to true", () => {
    const result = createDnsRecordSchema.safeParse({ ...base, proxied: true });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(true);
  });

  it("transforms boolean false to false", () => {
    const result = createDnsRecordSchema.safeParse({ ...base, proxied: false });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(false);
  });

  it("transforms string 'true' to true", () => {
    const result = createDnsRecordSchema.safeParse({ ...base, proxied: "true" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(true);
  });

  it("transforms string 'false' to false", () => {
    const result = createDnsRecordSchema.safeParse({ ...base, proxied: "false" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(false);
  });

  it("defaults proxied to false when omitted", () => {
    const result = createDnsRecordSchema.safeParse(base);
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(false);
  });

  it("accepts optional priority", () => {
    const result = createDnsRecordSchema.safeParse({ ...base, type: "MX", priority: 10 });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.priority).toBe(10);
  });
});

describe("updateDnsRecordSchema", () => {
  const base = { domainId: "dom-1", recordId: "rec-1", type: "A", name: "sub.test.com", content: "5.6.7.8", ttl: 1 };

  it("transforms string 'true' to true", () => {
    const result = updateDnsRecordSchema.safeParse({ ...base, proxied: "true" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(true);
  });

  it("transforms string 'false' to false", () => {
    const result = updateDnsRecordSchema.safeParse({ ...base, proxied: "false" });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(false);
  });

  it("transforms boolean false to false", () => {
    const result = updateDnsRecordSchema.safeParse({ ...base, proxied: false });
    expect(result.success).toBe(true);
    if (result.success) expect(result.data.proxied).toBe(false);
  });
});
