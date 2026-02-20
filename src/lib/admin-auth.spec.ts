/**
 * Admin Auth Tests — credential validation
 */

import { describe, it, expect, beforeEach, afterEach } from "@jest/globals";

const ORIGINAL_ENV = { ...process.env };

describe("validateAdminCredentials", () => {
  beforeEach(() => {
    jest.resetModules();
    process.env.ADMIN_EMAIL = "admin@coldbirds.com";
    process.env.ADMIN_PASSWORD = "supersecret";
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    jest.resetModules();
  });

  async function getValidate() {
    const mod = await import("./admin-auth");
    return mod.validateAdminCredentials;
  }

  it("should return true for valid credentials", async () => {
    const validate = await getValidate();
    expect(validate("admin@coldbirds.com", "supersecret")).toBe(true);
  });

  it("should return false for wrong email", async () => {
    const validate = await getValidate();
    expect(validate("wrong@example.com", "supersecret")).toBe(false);
  });

  it("should return false for wrong password", async () => {
    const validate = await getValidate();
    expect(validate("admin@coldbirds.com", "wrongpassword")).toBe(false);
  });

  it("should return false for both wrong", async () => {
    const validate = await getValidate();
    expect(validate("wrong@example.com", "wrongpassword")).toBe(false);
  });

  it("should return false when ADMIN_EMAIL is not set", async () => {
    delete process.env.ADMIN_EMAIL;
    const validate = await getValidate();
    expect(validate("admin@coldbirds.com", "supersecret")).toBe(false);
  });

  it("should return false when ADMIN_PASSWORD is not set", async () => {
    delete process.env.ADMIN_PASSWORD;
    const validate = await getValidate();
    expect(validate("admin@coldbirds.com", "supersecret")).toBe(false);
  });

  it("should return false for empty strings", async () => {
    const validate = await getValidate();
    expect(validate("", "")).toBe(false);
  });
});
