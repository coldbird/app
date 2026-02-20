/**
 * Email Service Tests — Resend email sending
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("resend", () => ({
  Resend: jest.fn<any>().mockImplementation(() => ({
    emails: {
      send: jest.fn<any>(),
    },
  })),
}));

import {
  sendVerificationEmail,
  sendWelcomeEmail,
  sendPasswordResetEmail,
  sendPasswordResetConfirmationEmail,
  sendDnsEditOtpEmail,
  sendEmailChangeOtpEmail,
} from "./email.service";

// Access the mock instance
const { Resend } = require("resend") as { Resend: jest.Mock };

describe("EmailService", () => {
  const mockSend = ((Resend as jest.Mock).mock.results[0]!.value as { emails: { send: jest.Mock<any> } }).emails.send;

  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe("sendVerificationEmail", () => {
    it("should send verification email with token link", async () => {
      const result = await sendVerificationEmail("user@example.com", "token_abc");

      expect(result.success).toBe(true);
    });

    it("should handle send failure gracefully", async () => {
      mockSend.mockRejectedValueOnce(new Error("Resend API error"));

      const result = await sendVerificationEmail("user@example.com", "token_abc");

      expect(result.success).toBe(false);
      expect(result.error).toBeDefined();
    });
  });

  describe("sendWelcomeEmail", () => {
    it("should send welcome email with name", async () => {
      const result = await sendWelcomeEmail("user@example.com", "John");

      expect(result.success).toBe(true);
    });

    it("should send welcome email without name", async () => {
      const result = await sendWelcomeEmail("user@example.com", null);

      expect(result.success).toBe(true);
    });
  });

  describe("sendPasswordResetEmail", () => {
    it("should send password reset link", async () => {
      const result = await sendPasswordResetEmail("user@example.com", "reset_token");

      expect(result.success).toBe(true);
    });
  });

  describe("sendPasswordResetConfirmationEmail", () => {
    it("should send confirmation after reset", async () => {
      const result = await sendPasswordResetConfirmationEmail("user@example.com");

      expect(result.success).toBe(true);
    });
  });

  describe("sendDnsEditOtpEmail", () => {
    it("should send DNS edit OTP with domain name", async () => {
      const result = await sendDnsEditOtpEmail("user@example.com", "654321", "example.com");

      expect(result.success).toBe(true);
    });
  });

  describe("sendEmailChangeOtpEmail", () => {
    it("should send email change OTP to new email", async () => {
      const result = await sendEmailChangeOtpEmail("new@example.com", "123456");

      expect(result.success).toBe(true);
    });
  });
});
