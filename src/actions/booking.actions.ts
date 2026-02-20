"use server";

import type { ActionResult, BookingRow } from "@/types";
import { withAuth, withAuthValidation } from "@/actions/helpers";
import {
  createBookingSchema,
  updateBookingSchema,
  cancelBookingSchema,
} from "@/lib/validators/booking";
import {
  createNewBooking,
  listBookings,
  getBooking,
  updateExistingBooking,
  cancelExistingBooking,
} from "@/services/booking.service";
import { findMailboxOptions } from "@/repositories/mailbox.repository";

// ─── List Bookings ──────────────────────────────────────────────────────────

export async function listBookingsAction(
  page?: number,
): Promise<ActionResult<{ items: BookingRow[]; total: number; page: number; pageSize: number }>> {
  return withAuth((userId) => listBookings(userId, page));
}

// ─── Get Single Booking ─────────────────────────────────────────────────────

export async function getBookingAction(
  bookingId: string,
): Promise<ActionResult<BookingRow>> {
  return withAuth((userId) => getBooking(userId, bookingId));
}

// ─── Create Booking ─────────────────────────────────────────────────────────

export async function createBookingAction(
  _prev: ActionResult<BookingRow>,
  formData: FormData,
): Promise<ActionResult<BookingRow>> {
  const raw = {
    mailboxId: formData.get("mailboxId"),
    toEmails: JSON.parse(formData.get("toEmails") as string || "[]"),
    subject: formData.get("subject") ?? undefined,
    startTime: formData.get("startTime"),
    duration: formData.get("duration"),
    meetLink: formData.get("meetLink"),
    message: formData.get("message") ?? undefined,
    timezone: formData.get("timezone"),
    includeUserAsGuest: formData.get("includeUserAsGuest"),
  };

  return withAuthValidation(createBookingSchema, raw, (data, userId) =>
    createNewBooking(userId, data),
  );
}

// ─── Update Booking ─────────────────────────────────────────────────────────

export async function updateBookingAction(
  _prev: ActionResult<BookingRow>,
  formData: FormData,
): Promise<ActionResult<BookingRow>> {
  const raw = {
    bookingId: formData.get("bookingId"),
    mailboxId: formData.get("mailboxId"),
    toEmails: JSON.parse(formData.get("toEmails") as string || "[]"),
    subject: formData.get("subject") ?? undefined,
    startTime: formData.get("startTime"),
    duration: formData.get("duration"),
    meetLink: formData.get("meetLink"),
    message: formData.get("message") ?? undefined,
    timezone: formData.get("timezone"),
    includeUserAsGuest: formData.get("includeUserAsGuest"),
  };

  return withAuthValidation(updateBookingSchema, raw, (data, userId) =>
    updateExistingBooking(userId, data),
  );
}

// ─── Cancel Booking ─────────────────────────────────────────────────────────

export async function cancelBookingAction(
  bookingId: string,
): Promise<ActionResult> {
  const raw = { bookingId };
  return withAuthValidation(cancelBookingSchema, raw, (data, userId) =>
    cancelExistingBooking(userId, data.bookingId),
  );
}

// ─── Mailbox Options (for booking form combobox) ────────────────────────────

export async function getMailboxOptionsAction(): Promise<
  ActionResult<{ id: string; emailAddress: string }[]>
> {
  return withAuth(async (userId) => {
    const mailboxes = await findMailboxOptions(userId);
    return {
      success: true,
      data: mailboxes.map((m) => ({ id: m.id, emailAddress: m.emailAddress })),
    };
  });
}
