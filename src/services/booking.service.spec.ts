/**
 * Booking Service Tests — Book calls from dashboard
 *
 * Breaking Point Analysis:
 * - booking.repository: createBooking, findBookingById, findBookingsByUser, updateBooking, cancelBooking
 * - mailbox.repository: findMailboxById (ownership verification)
 * - lib/ics: generateIcsEvent (RFC 5545)
 * - lib/smtp-send: sendSmtpEmail (nodemailer via mailbox credentials)
 */

import { describe, it, expect, jest, beforeEach } from "@jest/globals";

jest.mock("@/repositories/booking.repository");
jest.mock("@/repositories/mailbox.repository");
jest.mock("@/repositories/user.repository");
jest.mock("@/lib/ics");
jest.mock("@/lib/smtp-send");
jest.mock("@/services/booking-helpers");

import {
  createNewBooking,
  listBookings,
  getBooking,
  updateExistingBooking,
  cancelExistingBooking,
} from "./booking.service";

import { buildBooking, buildMailbox } from "@/test-utils";

const bookingRepo = require("@/repositories/booking.repository") as {
  createBooking: jest.Mock<any>;
  findBookingById: jest.Mock<any>;
  findBookingsByUser: jest.Mock<any>;
  updateBooking: jest.Mock<any>;
  cancelBooking: jest.Mock<any>;
};

const mailboxRepo = require("@/repositories/mailbox.repository") as {
  findMailboxById: jest.Mock<any>;
};

const icsLib = require("@/lib/ics") as {
  generateICS: jest.Mock<any>;
};

const smtpLib = require("@/lib/smtp-send") as {
  sendViaMailbox: jest.Mock<any>;
};

const userRepo = require("@/repositories/user.repository") as {
  findUserById: jest.Mock<any>;
};

const bookingHelpers = require("@/services/booking-helpers") as {
  toBookingRow: jest.Mock<any>;
  buildInviteHtml: jest.Mock<any>;
  extractSmtpCredentials: jest.Mock<any>;
};

const USER_ID = "user_1";

describe("BookingService", () => {
  beforeEach(() => {
    jest.clearAllMocks();
    icsLib.generateICS.mockReturnValue("BEGIN:VCALENDAR\nEND:VCALENDAR");
    smtpLib.sendViaMailbox.mockResolvedValue({ success: true });
    userRepo.findUserById.mockResolvedValue({ id: USER_ID, email: "user@test.com", name: "Test" });
    bookingHelpers.toBookingRow.mockImplementation((b: Record<string, unknown>) => b);
    bookingHelpers.buildInviteHtml.mockReturnValue("<p>invite</p>");
    bookingHelpers.extractSmtpCredentials.mockReturnValue({ host: "smtp.test.com", port: 587, user: "u", pass: "p" });
  });

  // ─── Create Booking ────────────────────────────────────────────────────────

  describe("createNewBooking", () => {
    it("should create a booking and send ICS invite", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", provider: "GSUITE", status: "ACTIVE" }),
        appPassword: "app-pass",
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);

      const booking = {
        ...buildBooking({ id: "book_1" }),
        attendees: [{ email: "attendee@example.com" }],
      };
      bookingRepo.createBooking.mockResolvedValue(booking);

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["attendee@example.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        subject: "Test Meeting",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: true,
      });

      expect(result.success).toBe(true);
      expect(bookingRepo.createBooking).toHaveBeenCalled();
      expect(smtpLib.sendViaMailbox).toHaveBeenCalled();
    });

    it("should return partial success when SMTP fails but booking saved", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", status: "ACTIVE" }),
        appPassword: "app-pass",
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      bookingRepo.createBooking.mockResolvedValue({
        ...buildBooking(),
        attendees: [{ email: "a@b.com" }],
      });
      smtpLib.sendViaMailbox.mockResolvedValue({ success: false, error: "SMTP timeout" });

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: true,
      });

      expect(result.success).toBe(true);
      expect(result.error).toBeDefined(); // Partial success with warning
    });

    it("should fail if mailbox not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await createNewBooking(USER_ID, {
        mailboxId: "nonexistent",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Mailbox");
    });

    it("should fail if mailbox is not active or warming", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "PENDING_SETUP" }),
      );

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("active");
    });

    it("should fail if user not found", async () => {
      mailboxRepo.findMailboxById.mockResolvedValue(
        buildMailbox({ id: "mb_1", status: "ACTIVE" }),
      );
      userRepo.findUserById.mockResolvedValue(null);

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("User not found");
    });

    it("should use emailAddress as organizer name when virtualProfile firstName is falsy", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", status: "ACTIVE" }),
        virtualProfile: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      bookingRepo.createBooking.mockResolvedValue({
        ...buildBooking(),
        attendees: [{ email: "a@b.com" }],
      });

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(true);
      expect(icsLib.generateICS).toHaveBeenCalledWith(
        expect.objectContaining({ organizerName: mailbox.emailAddress }),
      );
    });

    it("should not add user as guest when user.email is null", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", status: "ACTIVE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      userRepo.findUserById.mockResolvedValue({ id: USER_ID, email: null, name: "Test" });
      bookingRepo.createBooking.mockResolvedValue({
        ...buildBooking(),
        attendees: [{ email: "a@b.com" }],
      });

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: true,
      });

      expect(result.success).toBe(true);
      expect(icsLib.generateICS).toHaveBeenCalledWith(
        expect.objectContaining({ attendeeEmails: ["a@b.com"] }),
      );
    });

    it("should use default subject when subject is empty", async () => {
      const mailbox = {
        ...buildMailbox({ id: "mb_1", status: "ACTIVE" }),
        virtualProfile: { firstName: "John", lastName: "Doe" },
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      bookingRepo.createBooking.mockResolvedValue({
        ...buildBooking(),
        attendees: [{ email: "a@b.com" }],
      });

      const result = await createNewBooking(USER_ID, {
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-20T10:00:00Z",
        duration: 30,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        subject: "",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(true);
      expect(bookingRepo.createBooking).toHaveBeenCalledWith(
        expect.objectContaining({ subject: "Meeting with a@b.com" }),
      );
    });
  });

  // ─── List Bookings ─────────────────────────────────────────────────────────

  describe("listBookings", () => {
    it("should return paginated bookings for user", async () => {
      bookingRepo.findBookingsByUser.mockResolvedValue({
        items: [buildBooking(), buildBooking()],
        total: 10,
      });

      const result = await listBookings(USER_ID, 1);

      expect(result.success).toBe(true);
      expect(result.data?.items).toHaveLength(2);
      expect(result.data?.total).toBe(10);
    });
  });

  // ─── Get Booking ───────────────────────────────────────────────────────────

  describe("getBooking", () => {
    it("should return booking by id", async () => {
      const booking = {
        ...buildBooking({ id: "book_1" }),
        attendees: [{ email: "a@b.com" }],
      };
      bookingRepo.findBookingById.mockResolvedValue(booking);

      const result = await getBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
    });

    it("should fail if booking not found", async () => {
      bookingRepo.findBookingById.mockResolvedValue(null);

      const result = await getBooking(USER_ID, "nonexistent");

      expect(result.success).toBe(false);
    });
  });

  // ─── Update Booking ────────────────────────────────────────────────────────

  describe("updateExistingBooking", () => {
    it("should update booking and resend ICS", async () => {
      const existingBooking = {
        ...buildBooking({ id: "book_1", sequence: 0 }),
        attendees: [{ email: "a@b.com" }],
        mailbox: {
          ...buildMailbox({ id: "mb_1" }),
          appPassword: "pass",
        },
      };
      bookingRepo.findBookingById.mockResolvedValue(existingBooking);
      bookingRepo.updateBooking.mockResolvedValue({
        ...existingBooking,
        sequence: 1,
      });
      mailboxRepo.findMailboxById.mockResolvedValue(existingBooking.mailbox);

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: true,
      });

      expect(result.success).toBe(true);
    });

    it("should fail if booking not found", async () => {
      bookingRepo.findBookingById.mockResolvedValue(null);

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "nonexistent",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Booking not found");
    });

    it("should fail if booking is cancelled", async () => {
      bookingRepo.findBookingById.mockResolvedValue({
        ...buildBooking({ id: "book_1", status: "CANCELLED" }),
        attendees: [{ email: "a@b.com" }],
      });

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("cancelled");
    });

    it("should fail if mailbox not found", async () => {
      bookingRepo.findBookingById.mockResolvedValue({
        ...buildBooking({ id: "book_1" }),
        attendees: [{ email: "a@b.com" }],
      });
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "nonexistent",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("Mailbox");
    });

    it("should fail if user not found", async () => {
      bookingRepo.findBookingById.mockResolvedValue({
        ...buildBooking({ id: "book_1" }),
        attendees: [{ email: "a@b.com" }],
      });
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      userRepo.findUserById.mockResolvedValue(null);

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(false);
      expect(result.error).toContain("User not found");
    });

    it("should return partial success when SMTP fails", async () => {
      const existingBooking = {
        ...buildBooking({ id: "book_1", sequence: 0 }),
        attendees: [{ email: "a@b.com" }],
      };
      bookingRepo.findBookingById.mockResolvedValue(existingBooking);
      bookingRepo.updateBooking.mockResolvedValue({
        ...existingBooking,
        sequence: 1,
      });
      mailboxRepo.findMailboxById.mockResolvedValue(buildMailbox({ id: "mb_1" }));
      smtpLib.sendViaMailbox.mockResolvedValue({ success: false, error: "SMTP timeout" });

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(true);
      expect(result.error).toContain("email delivery failed");
    });
  });

  // ─── Cancel Booking ────────────────────────────────────────────────────────

  describe("cancelExistingBooking", () => {
    it("should cancel booking and send cancellation ICS", async () => {
      const booking = {
        ...buildBooking({ id: "book_1", status: "SCHEDULED" }),
        attendees: [{ email: "a@b.com" }],
        mailbox: {
          ...buildMailbox({ id: "mb_1" }),
          appPassword: "pass",
        },
      };
      bookingRepo.findBookingById.mockResolvedValue(booking);
      bookingRepo.cancelBooking.mockResolvedValue({
        ...booking,
        status: "CANCELLED",
      });
      mailboxRepo.findMailboxById.mockResolvedValue(booking.mailbox);

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
    });

    it("should fail if booking not found", async () => {
      bookingRepo.findBookingById.mockResolvedValue(null);

      const result = await cancelExistingBooking(USER_ID, "nonexistent");

      expect(result.success).toBe(false);
    });

    it("should fail if booking is already cancelled", async () => {
      bookingRepo.findBookingById.mockResolvedValue({
        ...buildBooking({ id: "book_1", status: "CANCELLED" }),
        attendees: [{ email: "a@b.com" }],
      });

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(false);
      expect(result.error).toContain("already cancelled");
    });

    it("should succeed without sending cancellation when mailbox is null", async () => {
      const existingBooking = {
        ...buildBooking({ id: "book_1", status: "SCHEDULED" }),
        attendees: [{ email: "a@b.com" }],
      };
      bookingRepo.findBookingById.mockResolvedValue(existingBooking);
      bookingRepo.cancelBooking.mockResolvedValue({
        ...existingBooking,
        status: "CANCELLED",
        sequence: 1,
        includeUserAsGuest: false,
      });
      mailboxRepo.findMailboxById.mockResolvedValue(null);

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
      expect(smtpLib.sendViaMailbox).not.toHaveBeenCalled();
    });

    it("should return partial success when cancellation SMTP fails", async () => {
      const booking = {
        ...buildBooking({ id: "book_1", status: "SCHEDULED" }),
        attendees: [{ email: "a@b.com" }],
        mailbox: buildMailbox({ id: "mb_1" }),
      };
      bookingRepo.findBookingById.mockResolvedValue(booking);
      bookingRepo.cancelBooking.mockResolvedValue({
        ...booking,
        status: "CANCELLED",
        sequence: 1,
      });
      mailboxRepo.findMailboxById.mockResolvedValue(booking.mailbox);
      smtpLib.sendViaMailbox.mockResolvedValue({ success: false, error: "SMTP down" });

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
    });

    it("should not duplicate user email in attendees when already present", async () => {
      const booking = {
        ...buildBooking({ id: "book_1", status: "SCHEDULED" }),
        attendees: [{ email: "user@test.com" }],
        mailbox: buildMailbox({ id: "mb_1" }),
      };
      bookingRepo.findBookingById.mockResolvedValue(booking);
      bookingRepo.cancelBooking.mockResolvedValue({
        ...booking,
        status: "CANCELLED",
        sequence: 1,
        includeUserAsGuest: true,
        attendees: [{ email: "user@test.com" }],
      });
      mailboxRepo.findMailboxById.mockResolvedValue(booking.mailbox);

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
      // user@test.com should not be duplicated
      expect(smtpLib.sendViaMailbox).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ to: ["user@test.com"] }),
      );
    });

    it("should skip adding user email when user is null", async () => {
      userRepo.findUserById.mockResolvedValue(null);

      const booking = {
        ...buildBooking({ id: "book_1", status: "SCHEDULED" }),
        attendees: [{ email: "a@b.com" }],
        mailbox: buildMailbox({ id: "mb_1" }),
      };
      bookingRepo.findBookingById.mockResolvedValue(booking);
      bookingRepo.cancelBooking.mockResolvedValue({
        ...booking,
        status: "CANCELLED",
        sequence: 1,
        includeUserAsGuest: true,
        attendees: [{ email: "a@b.com" }],
      });
      mailboxRepo.findMailboxById.mockResolvedValue(booking.mailbox);

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
      expect(smtpLib.sendViaMailbox).toHaveBeenCalledWith(
        expect.anything(),
        expect.objectContaining({ to: ["a@b.com"] }),
      );
    });

    it("should add user email to attendees when includeUserAsGuest and not already included", async () => {
      userRepo.findUserById.mockResolvedValue({ id: USER_ID, email: "user@test.com", name: "Test" });

      const booking = {
        ...buildBooking({ id: "book_1", status: "SCHEDULED" }),
        attendees: [{ email: "other@b.com" }],
        mailbox: buildMailbox({ id: "mb_1" }),
      };
      bookingRepo.findBookingById.mockResolvedValue(booking);
      bookingRepo.cancelBooking.mockResolvedValue({
        ...booking,
        status: "CANCELLED",
        sequence: 1,
        includeUserAsGuest: true,
        attendees: [{ email: "other@b.com" }],
      });
      mailboxRepo.findMailboxById.mockResolvedValue(booking.mailbox);

      const result = await cancelExistingBooking(USER_ID, "book_1");

      expect(result.success).toBe(true);
      // user email should be added to ICS attendeeEmails (via allAttendees.push)
      expect(icsLib.generateICS).toHaveBeenCalledWith(
        expect.objectContaining({ attendeeEmails: ["other@b.com", "user@test.com"] }),
      );
    });

    it("should use emailAddress as organizer for update when virtualProfile is null", async () => {
      const existingBooking = {
        ...buildBooking({ id: "book_1", sequence: 0 }),
        attendees: [{ email: "a@b.com" }],
      };
      bookingRepo.findBookingById.mockResolvedValue(existingBooking);
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        virtualProfile: null,
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      bookingRepo.updateBooking.mockResolvedValue({ ...existingBooking, sequence: 1 });

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(true);
      expect(icsLib.generateICS).toHaveBeenCalledWith(
        expect.objectContaining({ organizerName: mailbox.emailAddress }),
      );
    });

    it("should use virtualProfile name as organizer when firstName is defined", async () => {
      const existingBooking = {
        ...buildBooking({ id: "book_1", sequence: 0 }),
        attendees: [{ email: "a@b.com" }],
      };
      bookingRepo.findBookingById.mockResolvedValue(existingBooking);
      const mailbox = {
        ...buildMailbox({ id: "mb_1" }),
        virtualProfile: { firstName: "Alice", lastName: "Smith" },
      };
      mailboxRepo.findMailboxById.mockResolvedValue(mailbox);
      bookingRepo.updateBooking.mockResolvedValue({ ...existingBooking, sequence: 1 });

      const result = await updateExistingBooking(USER_ID, {
        bookingId: "book_1",
        mailboxId: "mb_1",
        toEmails: ["a@b.com"],
        startTime: "2026-02-21T10:00:00Z",
        duration: 60,
        timezone: "America/New_York",
        meetLink: "https://meet.google.com/test",
        includeUserAsGuest: false,
      });

      expect(result.success).toBe(true);
      expect(icsLib.generateICS).toHaveBeenCalledWith(
        expect.objectContaining({ organizerName: "Alice Smith" }),
      );
    });
  });
});
