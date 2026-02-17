import type { ActionResult, BookingRow } from "@/types";
import type { CreateBookingInput, UpdateBookingInput } from "@/lib/validators/booking";
import {
  createBooking,
  findBookingById,
  findBookingsByUser,
  updateBooking,
  cancelBooking,
} from "@/repositories/booking.repository";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { findUserById } from "@/repositories/user.repository";
import { generateICS } from "@/lib/ics";
import { sendViaMailbox } from "@/lib/smtp-send";
import { toBookingRow, buildInviteHtml, extractSmtpCredentials } from "@/services/booking-helpers";

// ─── Create Booking ─────────────────────────────────────────────────────────

export async function createNewBooking(
  userId: string,
  input: CreateBookingInput,
): Promise<ActionResult<BookingRow>> {
  const mailbox = await findMailboxById(input.mailboxId, userId);
  if (!mailbox) return { success: false, error: "Mailbox not found or not accessible." };
  if (mailbox.status !== "ACTIVE" && mailbox.status !== "WARMING") {
    return { success: false, error: "Mailbox must be active to send invites." };
  }

  const user = await findUserById(userId);
  if (!user) return { success: false, error: "User not found." };

  const icsUid = `${crypto.randomUUID()}@coldbirds.com`;
  const allAttendees = [...input.toEmails];
  if (input.includeUserAsGuest && user.email && !allAttendees.includes(user.email)) {
    allAttendees.push(user.email);
  }

  const subject = input.subject || `Meeting with ${input.toEmails[0]}`;
  const startTime = new Date(input.startTime);

  const booking = await createBooking({
    userId,
    mailboxId: input.mailboxId,
    subject,
    meetLink: input.meetLink,
    message: input.message || null,
    startTime,
    duration: input.duration,
    timezone: input.timezone,
    includeUserAsGuest: input.includeUserAsGuest,
    icsUid,
    attendeeEmails: input.toEmails,
  });

  const organizerName = mailbox.virtualProfile?.firstName
    ? `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`
    : mailbox.emailAddress;

  const icsContent = generateICS({
    uid: icsUid,
    sequence: 0,
    method: "REQUEST",
    summary: subject,
    description: input.message || "",
    startTime,
    durationMinutes: input.duration,
    timezone: input.timezone,
    location: input.meetLink,
    organizerEmail: mailbox.emailAddress,
    organizerName,
    attendeeEmails: allAttendees,
  });

  const sendResult = await sendViaMailbox(extractSmtpCredentials(mailbox), {
    to: input.toEmails,
    subject: `Invitation: ${subject}`,
    html: buildInviteHtml({ subject, meetLink: input.meetLink, startTime, duration: input.duration, timezone: input.timezone, message: input.message || null }),
    icsContent,
    icsMethod: "REQUEST",
  });

  if (!sendResult.success) {
    return { success: true, data: toBookingRow(booking), error: `Booking created but email delivery failed: ${sendResult.error}` };
  }
  return { success: true, data: toBookingRow(booking) };
}

// ─── List Bookings ──────────────────────────────────────────────────────────

export async function listBookings(
  userId: string,
  page?: number,
): Promise<ActionResult<{ items: BookingRow[]; total: number; page: number; pageSize: number }>> {
  const result = await findBookingsByUser({ userId, page });
  return {
    success: true,
    data: {
      items: result.items.map(toBookingRow),
      total: result.total,
      page: result.page,
      pageSize: result.pageSize,
    },
  };
}

// ─── Get Booking ────────────────────────────────────────────────────────────

export async function getBooking(
  userId: string,
  bookingId: string,
): Promise<ActionResult<BookingRow>> {
  const booking = await findBookingById(bookingId, userId);
  if (!booking) return { success: false, error: "Booking not found." };
  return { success: true, data: toBookingRow(booking) };
}

// ─── Update Booking ─────────────────────────────────────────────────────────

export async function updateExistingBooking(
  userId: string,
  input: UpdateBookingInput,
): Promise<ActionResult<BookingRow>> {
  const existing = await findBookingById(input.bookingId, userId);
  if (!existing) return { success: false, error: "Booking not found." };
  if (existing.status === "CANCELLED") return { success: false, error: "Cannot edit a cancelled booking." };

  const mailbox = await findMailboxById(input.mailboxId, userId);
  if (!mailbox) return { success: false, error: "Mailbox not found or not accessible." };

  const user = await findUserById(userId);
  if (!user) return { success: false, error: "User not found." };

  const allAttendees = [...input.toEmails];
  if (input.includeUserAsGuest && user.email && !allAttendees.includes(user.email)) {
    allAttendees.push(user.email);
  }

  const subject = input.subject || `Meeting with ${input.toEmails[0]}`;
  const startTime = new Date(input.startTime);

  const booking = await updateBooking(input.bookingId, userId, {
    mailboxId: input.mailboxId,
    subject,
    meetLink: input.meetLink,
    message: input.message || null,
    startTime,
    duration: input.duration,
    timezone: input.timezone,
    includeUserAsGuest: input.includeUserAsGuest,
    attendeeEmails: input.toEmails,
  });

  const organizerName = mailbox.virtualProfile?.firstName
    ? `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`
    : mailbox.emailAddress;

  const icsContent = generateICS({
    uid: existing.icsUid,
    sequence: booking.sequence,
    method: "REQUEST",
    summary: subject,
    description: input.message || "",
    startTime,
    durationMinutes: input.duration,
    timezone: input.timezone,
    location: input.meetLink,
    organizerEmail: mailbox.emailAddress,
    organizerName,
    attendeeEmails: allAttendees,
  });

  const sendResult = await sendViaMailbox(extractSmtpCredentials(mailbox), {
    to: input.toEmails,
    subject: `Updated: ${subject}`,
    html: buildInviteHtml({ subject, meetLink: input.meetLink, startTime, duration: input.duration, timezone: input.timezone, message: input.message || null }),
    icsContent,
    icsMethod: "REQUEST",
  });

  if (!sendResult.success) {
    return { success: true, data: toBookingRow(booking), error: `Booking updated but email delivery failed: ${sendResult.error}` };
  }
  return { success: true, data: toBookingRow(booking) };
}

// ─── Cancel Booking ─────────────────────────────────────────────────────────

export async function cancelExistingBooking(
  userId: string,
  bookingId: string,
): Promise<ActionResult> {
  const existing = await findBookingById(bookingId, userId);
  if (!existing) return { success: false, error: "Booking not found." };
  if (existing.status === "CANCELLED") return { success: false, error: "Booking is already cancelled." };

  const mailbox = await findMailboxById(existing.mailboxId, userId);
  const booking = await cancelBooking(bookingId, userId);

  const user = await findUserById(userId);
  const allAttendees = booking.attendees.map((a) => a.email);
  if (booking.includeUserAsGuest && user?.email && !allAttendees.includes(user.email)) {
    allAttendees.push(user.email);
  }

  if (mailbox) {
    const icsContent = generateICS({
      uid: existing.icsUid,
      sequence: booking.sequence,
      method: "CANCEL",
      summary: existing.subject,
      description: "This meeting has been cancelled.",
      startTime: existing.startTime,
      durationMinutes: existing.duration,
      timezone: existing.timezone,
      location: existing.meetLink,
      organizerEmail: mailbox.emailAddress,
      organizerName: mailbox.emailAddress,
      attendeeEmails: allAttendees,
    });

    await sendViaMailbox(extractSmtpCredentials(mailbox), {
      to: booking.attendees.map((a) => a.email),
      subject: `Cancelled: ${existing.subject}`,
      html: buildInviteHtml({
        subject: existing.subject,
        meetLink: existing.meetLink,
        startTime: existing.startTime,
        duration: existing.duration,
        timezone: existing.timezone,
        message: null,
        isCancellation: true,
      }),
      icsContent,
      icsMethod: "CANCEL",
    });
  }

  return { success: true };
}
