/**
 * Shared Validators — optionalDomainSchema, domainSchema, emailSchema, etc.
 */

import { describe, it, expect } from "@jest/globals";
import { emailSchema, idSchema, passwordSchema, optionalString, domainSchema, optionalDomainSchema } from "./shared";

describe("emailSchema", () => {
  it("lowercases valid email", () => {
    const result = emailSchema.safeParse("Test@Example.COM");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("test@example.com");
  });

  it("rejects invalid email", () => {
    const result = emailSchema.safeParse("not-email");
    expect(result.success).toBe(false);
  });
});

describe("idSchema", () => {
  it("rejects empty string", () => {
    const result = idSchema.safeParse("");
    expect(result.success).toBe(false);
  });

  it("accepts non-empty string", () => {
    const result = idSchema.safeParse("abc");
    expect(result.success).toBe(true);
  });
});

describe("passwordSchema", () => {
  it("rejects short password", () => {
    const result = passwordSchema.safeParse("Ab1");
    expect(result.success).toBe(false);
  });

  it("rejects missing uppercase", () => {
    const result = passwordSchema.safeParse("abcdefgh1");
    expect(result.success).toBe(false);
  });
});

describe("optionalString", () => {
  it("accepts empty string", () => {
    const schema = optionalString(100);
    const result = schema.safeParse("");
    expect(result.success).toBe(true);
  });

  it("accepts undefined", () => {
    const schema = optionalString(100);
    const result = schema.safeParse(undefined);
    expect(result.success).toBe(true);
  });
});

describe("domainSchema", () => {
  it("strips protocol from domain", () => {
    const schema = domainSchema(200);
    const result = schema.safeParse("https://example.com/");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("example.com");
  });

  it("rejects empty string", () => {
    const schema = domainSchema(200);
    const result = schema.safeParse("");
    expect(result.success).toBe(false);
  });
});

describe("optionalDomainSchema", () => {
  it("strips protocol from non-empty value", () => {
    const schema = optionalDomainSchema(200);
    const result = schema.safeParse("https://example.com/");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("example.com");
  });

  it("passes through empty string unchanged (falsy path)", () => {
    const schema = optionalDomainSchema(200);
    const result = schema.safeParse("");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("");
  });

  it("passes through undefined", () => {
    const schema = optionalDomainSchema(200);
    const result = schema.safeParse(undefined);
    expect(result.success).toBe(true);
  });

  it("strips http protocol", () => {
    const schema = optionalDomainSchema(200);
    const result = schema.safeParse("http://test.io/");
    expect(result.success).toBe(true);
    if (result.success) expect(result.data).toBe("test.io");
  });
});
