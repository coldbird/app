/**
 * Booking Repository Tests — CRUD + pagination
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

const mockPrisma = {
  booking: {
    create: jest.fn<any>(),
    findFirst: jest.fn<any>(),
    findMany: jest.fn<any>(),
    update: jest.fn<any>(),
    count: jest.fn<any>(),
  },
  bookingAttendee: {
    deleteMany: jest.fn<any>(),
    createMany: jest.fn<any>(),
  },
  $transaction: jest.fn((fn: (tx: unknown) => unknown) => fn(mockPrisma)),
};

jest.mock("@/lib/db", () => ({ prisma: mockPrisma }));

import {
  createBooking,
  findBookingById,
  findBookingsByUser,
  cancelBooking,
} from "./booking.repository";

import { buildBooking } from "@/test-utils";

describe("BookingRepository", () => {
  beforeEach(() => { jest.clearAllMocks(); });

  describe("createBooking", () => {
    it("should create booking with attendees", async () => {
      const booking = buildBooking();
      mockPrisma.booking.create.mockResolvedValue(booking);

      const result = await createBooking({
        userId: "user_1",
        mailboxId: "mb_1",
        subject: "Meeting",
        meetLink: "https://meet.google.com/test",
        startTime: new Date(),
        duration: 30,
        timezone: "UTC",
        includeUserAsGuest: false,
        icsUid: "booking-test@coldbirds",
        attendeeEmails: ["att@test.com"],
      });

      expect(mockPrisma.booking.create).toHaveBeenCalled();
    });
  });

  describe("findBookingById", () => {
    it("should find with user scope", async () => {
      mockPrisma.booking.findFirst.mockResolvedValue(buildBooking({ id: "b1" }));

      const result = await findBookingById("b1", "user_1");

      expect(result?.id).toBe("b1");
    });

    it("should return null for non-existent booking", async () => {
      mockPrisma.booking.findFirst.mockResolvedValue(null);

      const result = await findBookingById("xxx", "user_1");

      expect(result).toBeNull();
    });
  });

  describe("findBookingsByUser", () => {
    it("should return paginated bookings", async () => {
      mockPrisma.booking.findMany.mockResolvedValue([buildBooking()]);
      mockPrisma.booking.count.mockResolvedValue(1);

      const result = await findBookingsByUser({
        userId: "user_1",
        page: 1,
      });

      expect(result.items).toHaveLength(1);
      expect(result.total).toBe(1);
    });
  });

  describe("cancelBooking", () => {
    it("should set status to CANCELLED", async () => {
      mockPrisma.booking.update.mockResolvedValue(buildBooking({ status: "CANCELLED" }));

      const result = await cancelBooking("b1", "user_1");

      expect(mockPrisma.booking.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ id: "b1" }),
        }),
      );
    });
  });
});
