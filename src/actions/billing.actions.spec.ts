import { describe, it, expect, jest, beforeEach } from "@jest/globals";
import type { ActionResult } from "@/types";

// ── Mocks ─────────────────────────────────────────────────────────────────────

const mockService = {
  listUsersForBilling: jest.fn<any>(),
  getBillingProfileData: jest.fn<any>(),
  saveBillingProfile: jest.fn<any>(),
  sendBillingPaymentDetails: jest.fn<any>(),
};

const mockInvoiceService = {
  generateInvoice: jest.fn<any>(),
  getInvoiceDownloadUrl: jest.fn<any>(),
};

jest.mock("@/services/billing.service", () => mockService);
jest.mock("@/services/invoice.service", () => mockInvoiceService);
jest.mock("@react-pdf/renderer", () => ({ renderToBuffer: jest.fn() }));
jest.mock("@/lib/invoice-pdf", () => ({ InvoicePdf: () => null }));

import {
  listUsersForBillingAction,
  getBillingProfileAction,
  upsertBillingProfileAction,
  sendBillingPaymentDetailsAction,
} from "./billing.actions";

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("BillingActions", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("listUsersForBillingAction", () => {
    it("should return success from service", async () => {
      const expected: ActionResult<unknown[]> = { success: true, data: [] };
      mockService.listUsersForBilling.mockResolvedValue(expected);
      const result = await listUsersForBillingAction();
      expect(result.success).toBe(true);
      expect(mockService.listUsersForBilling).toHaveBeenCalledTimes(1);
    });
  });

  describe("getBillingProfileAction", () => {
    it("should delegate to service with userId", async () => {
      const expected: ActionResult<unknown> = { success: true, data: { profile: null, counts: { gsuite: 0, outlook: 0, smtp: 0, total: 0 }, userName: "Alice", userEmail: "alice@example.com" } };
      mockService.getBillingProfileData.mockResolvedValue(expected);
      const result = await getBillingProfileAction("user_1");
      expect(result.success).toBe(true);
      expect(mockService.getBillingProfileData).toHaveBeenCalledWith("user_1");
    });
  });

  describe("upsertBillingProfileAction", () => {
    it("should return validation error when userId is missing", async () => {
      const formData = new FormData();
      // No userId — only required field
      formData.set("companyName", "Acme Corp");
      const result = await upsertBillingProfileAction({ success: false, error: "" }, formData);
      expect(result.success).toBe(false);
    });

    it("should call saveBillingProfile on valid data", async () => {
      mockService.saveBillingProfile.mockResolvedValue({ success: true });
      const formData = new FormData();
      formData.set("userId", "user_1");
      formData.set("companyName", "Acme Corp");
      formData.set("addressLine1", "123 Main St");
      formData.set("city", "Mumbai");
      formData.set("country", "India");
      formData.set("applyGst", "true");
      formData.set("billingStartDate", "2026-01-15");
      formData.set("gsuiteListedPrice", "5");
      formData.set("gsuiteBilledPrice", "2.45");
      formData.set("outlookListedPrice", "5");
      formData.set("outlookBilledPrice", "3");
      formData.set("smtpListedPrice", "5");
      formData.set("smtpBilledPrice", "5");
      formData.set("vaEnabled", "true");
      formData.set("vaCount", "1");
      formData.set("vaRateType", "MONTHLY");
      formData.set("vaRate", "750");
      formData.set("placementTestingEnabled", "false");
      formData.set("placementTestingRatePerMailbox", "0.5");
      const result = await upsertBillingProfileAction({ success: false, error: "" }, formData);
      expect(result.success).toBe(true);
      expect(mockService.saveBillingProfile).toHaveBeenCalledWith(
        "user_1",
        expect.objectContaining({ companyName: "Acme Corp" }),
      );
    });
  });

  describe("sendBillingPaymentDetailsAction", () => {
    it("should delegate to billing service with userId", async () => {
      mockService.sendBillingPaymentDetails.mockResolvedValue({ success: true });

      const result = await sendBillingPaymentDetailsAction("user_1");

      expect(result.success).toBe(true);
      expect(mockService.sendBillingPaymentDetails).toHaveBeenCalledWith("user_1");
    });
  });
});
