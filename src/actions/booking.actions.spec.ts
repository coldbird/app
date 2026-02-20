/**
 * Booking Actions Tests — Create, update, cancel meetings
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/lib/auth");
jest.mock("@/services/booking.service");
jest.mock("@/repositories/mailbox.repository");

import {
  listBookingsAction,
  getBookingAction,
  createBookingAction,
  updateBookingAction,
  cancelBookingAction,
  getMailboxOptionsAction,
} from "./booking.actions";

import { mockSession } from "@/test-utils/action-helpers";
import { buildBooking } from "@/test-utils";

const bookingService = require("@/services/booking.service") as {
  listBookings: jest.Mock<any>;
  getBooking: jest.Mock<any>;
  createNewBooking: jest.Mock<any>;
  updateExistingBooking: jest.Mock<any>;
  cancelExistingBooking: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxOptions: jest.Mock<any>;
};

const INIT = { success: false, error: "" };

describe("BookingActions", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockSession("user_1");
  });

  describe("listBookingsAction", () => {
    it("should return paginated bookings", async () => {
      bookingService.listBookings.mockResolvedValue({
        success: true,
        data: { items: [buildBooking()], total: 1, page: 1, pageSize: 25 },
      });

      const result = await listBookingsAction();

      expect(result.success).toBe(true);
      expect(result.data?.items).toHaveLength(1);
    });
  });

  describe("getBookingAction", () => {
    it("should return booking details", async () => {
      bookingService.getBooking.mockResolvedValue({
        success: true,
        data: buildBooking({ id: "book_1" }),
      });

      const result = await getBookingAction("book_1");

      expect(result.success).toBe(true);
    });
  });

  describe("createBookingAction", () => {
    it("should create booking with valid formdata", async () => {
      bookingService.createNewBooking.mockResolvedValue({
        success: true,
        data: buildBooking(),
      });

      const formData = new FormData();
      formData.set("mailboxId", "mb_1");
      formData.set("toEmails", JSON.stringify(["attendee@example.com"]));
      formData.set("startTime", "2026-02-20T10:00:00Z");
      formData.set("duration", "30");
      formData.set("timezone", "America/New_York");
      formData.set("subject", "Test Meeting");
      formData.set("meetLink", "https://meet.google.com/abc-def-ghi");

      const result = await createBookingAction(INIT, formData);

      expect(result.success).toBe(true);
    });
  });

  describe("cancelBookingAction", () => {
    it("should cancel booking", async () => {
      bookingService.cancelExistingBooking.mockResolvedValue({ success: true });

      const result = await cancelBookingAction("book_1");

      expect(result.success).toBe(true);
    });
  });

  describe("getMailboxOptionsAction", () => {
    it("should return mailbox options for booking", async () => {
      mailboxRepo.findMailboxOptions.mockResolvedValue([
        { id: "mb_1", emailAddress: "a@example.com" },
      ]);

      const result = await getMailboxOptionsAction();

      expect(result.success).toBe(true);
    });
  });
});
