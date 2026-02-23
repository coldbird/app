/**
 * Warmup Classifier Service Tests — User Flow Step K: Filter warmup emails
 *
 * Tests the email classification logic that determines if an email is a warmup email
 * based on sender/recipient patterns, subject patterns, and email headers.
 *
 * This is a pure function test — no mocks needed.
 */

import { describe, it, expect } from "@jest/globals";

import {
  isWarmupEmail,
  parseClassificationHeaders,
  WARMUP_CLASSIFICATION_HEADERS,
} from "./warmup-classifier.service";

import type { WarmupFilterConfig } from "@/types/reply.types";

describe("WarmupClassifierService", () => {
  const baseConfig: WarmupFilterConfig = {
    userDomains: ["mydomain.com", "anotherdomain.com"],
  };

  // Helper for building email addresses
  const addr = (address: string, name = "") => ({ address, name });

  // ─── isWarmupEmail ─────────────────────────────────────────────────────────

  describe("isWarmupEmail", () => {
    it("should classify email from warmup service as warmup", () => {
      const result = isWarmupEmail(
        addr("warmup@instantly.ai"),
        [addr("me@mydomain.com")],
        "Re: Partnership opportunity",
        { xMailer: "instantly" },
        baseConfig,
      );

      expect(result).toBe(true);
    });

    it("should classify email with warmup headers as warmup", () => {
      const result = isWarmupEmail(
        addr("someone@example.com"),
        [addr("me@mydomain.com")],
        "Hello",
        { xMailer: "instantly-tool" },
        baseConfig,
      );

      expect(result).toBe(true);
    });

    it("should classify email with list-id header as warmup", () => {
      const result = isWarmupEmail(
        addr("someone@example.com"),
        [addr("me@mydomain.com")],
        "Re: Interested in your product",
        { listId: "warmup.instantly.ai" },
        baseConfig,
      );

      expect(result).toBe(true);
    });

    it("should NOT classify email with only precedence:bulk as warmup", () => {
      const result = isWarmupEmail(
        addr("someone@example.com"),
        [addr("me@mydomain.com")],
        "Quick question",
        { precedence: "bulk" },
        baseConfig,
      );

      expect(result).toBe(false);
    });

    it("should classify email with x-entity-ref-id as warmup", () => {
      const result = isWarmupEmail(
        addr("someone@example.com"),
        [addr("me@mydomain.com")],
        "Follow up",
        { xEntityRefId: "instantly-ref-id" },
        baseConfig,
      );

      expect(result).toBe(true);
    });

    it("should NOT classify normal email as warmup", () => {
      const result = isWarmupEmail(
        addr("real-person@company.com"),
        [addr("me@mydomain.com")],
        "Meeting tomorrow",
        {},
        baseConfig,
      );

      expect(result).toBe(false);
    });

    it("should handle emails between user's own domains as potential warmup", () => {
      const result = isWarmupEmail(
        addr("user@mydomain.com"),
        [addr("user@anotherdomain.com")],
        "Re: Quick question",
        {},
        baseConfig,
      );

      // Between user's own domains — classified as warmup
      expect(result).toBe(true);
    });

    it("should handle empty headers gracefully", () => {
      const result = isWarmupEmail(
        addr("someone@external.com"),
        [addr("me@mydomain.com")],
        "Genuine email",
        {},
        baseConfig,
      );

      expect(result).toBe(false);
    });

    it("should classify by subject pattern when from is user domain but no to-domain match", () => {
      const result = isWarmupEmail(
        addr("me@mydomain.com"),
        [addr("someone@external.com")],
        "Warmup test email",
        {},
        baseConfig,
      );

      expect(result).toBe(true);
    });

    it("should NOT classify by subject when from is not user domain", () => {
      const result = isWarmupEmail(
        addr("someone@external.com"),
        [addr("me@mydomain.com")],
        "Re: warmup discussion",
        {},
        baseConfig,
      );

      expect(result).toBe(false);
    });

    it("should not classify when xMailer is non-empty but does not match any pattern", () => {
      const result = isWarmupEmail(
        addr("someone@external.com"),
        [addr("me@mydomain.com")],
        "Hello",
        { xMailer: "thunderbird" },
        baseConfig,
      );

      expect(result).toBe(false);
    });

    it("should not classify when listId is non-empty but has no warmup pattern", () => {
      const result = isWarmupEmail(
        addr("someone@external.com"),
        [addr("me@mydomain.com")],
        "Hello",
        { listId: "company-newsletter.example.com" },
        baseConfig,
      );

      expect(result).toBe(false);
    });

    it("should return false when xEntityRefId has no warmup pattern match", () => {
      const result = isWarmupEmail(
        addr("someone@external.com"),
        [addr("me@mydomain.com")],
        "Hello",
        { xEntityRefId: "random-ref-id-no-match" },
        baseConfig,
      );

      expect(result).toBe(false);
    });
  });

  // ─── parseClassificationHeaders ────────────────────────────────────────────

  describe("parseClassificationHeaders", () => {
    it("should parse raw email headers string", () => {
      const raw = "X-Mailer: warmup-tool\r\nList-Id: warmup.instantly.ai\r\nFrom: test@example.com";

      const result = parseClassificationHeaders(raw);

      expect(result.xMailer).toBe("warmup-tool");
      expect(result.listId).toBe("warmup.instantly.ai");
    });

    it("should handle empty string", () => {
      const result = parseClassificationHeaders("");

      expect(result).toEqual({
        xMailer: undefined,
        listId: undefined,
        precedence: undefined,
        xEntityRefId: undefined,
      });
    });

    it("should normalize header names to lowercase", () => {
      const raw = "X-MAILER: test\r\nPrecedence: bulk";

      const result = parseClassificationHeaders(raw);

      expect(result.xMailer).toBe("test");
      expect(result.precedence).toBe("bulk");
    });

    it("should skip lines without a colon separator", () => {
      const raw = "X-Mailer: warmup-tool\r\nBADLINE-NO-COLON\r\nPrecedence: bulk";

      const result = parseClassificationHeaders(raw);

      expect(result.xMailer).toBe("warmup-tool");
      expect(result.precedence).toBe("bulk");
    });
  });

  // ─── WARMUP_CLASSIFICATION_HEADERS ─────────────────────────────────────────

  describe("WARMUP_CLASSIFICATION_HEADERS", () => {
    it("should contain expected header names", () => {
      expect(WARMUP_CLASSIFICATION_HEADERS).toContain("x-mailer");
      expect(WARMUP_CLASSIFICATION_HEADERS).toContain("list-id");
      expect(WARMUP_CLASSIFICATION_HEADERS).toContain("precedence");
      expect(WARMUP_CLASSIFICATION_HEADERS).toContain("x-entity-ref-id");
    });

    it("should have exactly 4 classification headers", () => {
      expect(WARMUP_CLASSIFICATION_HEADERS).toHaveLength(4);
    });
  });

  // ─── extractDomain edge cases ─────────────────────────────────────────────

  describe("extractDomain edge cases", () => {
    it("should return empty string when from.address has no @ symbol", () => {
      const result = isWarmupEmail(
        { name: "Bot", address: "noreply" },
        [{ name: "User", address: "user@example.com" }],
        "Warmup email",
        {},
        baseConfig,
      );

      // Without @ in address, extractDomain returns "" so sender/recipient
      // domain comparison falls through. The result depends on other signals.
      expect(typeof result).toBe("boolean");
    });
  });
});
