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
  sendBillingPaymentDetailsEmail,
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

  describe("sendBillingPaymentDetailsEmail", () => {
    it("should send payment details email with reply-to and billing sections", async () => {
      const result = await sendBillingPaymentDetailsEmail("customer@example.com", {
        customerName: "Acme Pvt Ltd",
        customerEmail: "customer@example.com",
        customerAddress: "123 Main Street, Mumbai, Maharashtra, India, 400001",
        billingCycleDay: 15,
        currency: "INR",
        tax: {
          shouldApply: true,
          country: "India",
          label: "GST (18%)",
        },
        providers: [
          { provider: "Google Workspace", listedPrice: 5, discountedPrice: 2.45 },
          { provider: "Microsoft 365", listedPrice: 5, discountedPrice: null },
        ],
        virtualAssistant: {
          enabled: true,
          count: 2,
          rate: 750,
          rateType: "MONTHLY",
          monthlyCost: 1500,
        },
        placementTesting: {
          enabled: true,
          ratePerMailbox: 0.5,
          mailboxCount: 10,
          monthlyCost: 5,
        },
      });

      expect(result.success).toBe(true);
      expect(mockSend).toHaveBeenCalledWith(
        expect.objectContaining({
          to: "customer@example.com",
          replyTo: "soni+coldbirds@elitale.com",
          subject: expect.stringContaining("Payment Details"),
          html: expect.stringContaining("ELITALE SOFTWARE PRIVATE LIMITED"),
        }),
      );

      const payload = mockSend.mock.calls[0]?.[0] as { html: string };
      expect(payload.html).toContain("Acme Pvt Ltd");
      expect(payload.html).toContain("123 Main Street, Mumbai, Maharashtra, India, 400001");
      expect(payload.html).toContain("Billing cycle");
      expect(payload.html).toContain("GST (18%)");
      expect(payload.html).toContain("Google Workspace");
      expect(payload.html).toContain("₹2.45");
      expect(payload.html).toContain("Virtual assistant");
      expect(payload.html).toContain("Placement testing");
      expect(payload.html).toContain("STATE BANK OF INDIA");
      expect(payload.html).toContain("reply to <strong>soni+coldbirds@elitale.com</strong> with <strong>confirm</strong>");
      expect(payload.html).toContain("reach out on WhatsApp and the team will clarify the payment details");
      expect(payload.html).toContain("Please add these bank details to your online banking beneficiary list");
      expect(payload.html).toContain("we can send you a payment link instead");
    });

    it("should omit the tax section and discounted pricing column when no discounts exist", async () => {
      await sendBillingPaymentDetailsEmail("customer@example.com", {
        customerName: "Acme LLC",
        customerEmail: "customer@example.com",
        customerAddress: "500 Market Street, San Francisco, CA, USA",
        billingCycleDay: 7,
        currency: "USD",
        tax: {
          shouldApply: false,
          country: "United States",
          label: null,
        },
        providers: [
          { provider: "SMTP", listedPrice: 5, discountedPrice: null },
        ],
        virtualAssistant: {
          enabled: false,
          count: 0,
          rate: 0,
          rateType: "MONTHLY",
          monthlyCost: 0,
        },
        placementTesting: {
          enabled: false,
          ratePerMailbox: 0,
          mailboxCount: 0,
          monthlyCost: 0,
        },
      });

      const payload = mockSend.mock.calls[0]?.[0] as { html: string };
      expect(payload.html).not.toContain("Tax details");
      expect(payload.html).not.toContain("GST (18%)");
      expect(payload.html).not.toContain("Discounted pricing");
    });
  });
});
