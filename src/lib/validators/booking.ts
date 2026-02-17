import { z } from "zod";
import { emailSchema, idSchema, optionalString } from "./shared";

// ─── Duration options ───────────────────────────────────────────────────────

export const BOOKING_DURATIONS = [15, 30, 45, 60] as const;
export type BookingDuration = (typeof BOOKING_DURATIONS)[number];

// ─── Create Booking ─────────────────────────────────────────────────────────

export const createBookingSchema = z.object({
  mailboxId: idSchema,
  toEmails: z
    .array(emailSchema)
    .min(1, "At least one recipient email is required.")
    .max(20, "Maximum 20 recipient emails allowed."),
  subject: optionalString(200),
  startTime: z
    .string()
    .min(1, "Start time is required.")
    .refine(
      (val) => !isNaN(Date.parse(val)),
      "Invalid date/time format.",
    )
    .refine(
      (val) => new Date(val).getTime() > Date.now(),
      "Start time must be in the future.",
    ),
  duration: z.coerce
    .number()
    .refine(
      (val): val is BookingDuration => BOOKING_DURATIONS.includes(val as BookingDuration),
      "Duration must be 15, 30, 45, or 60 minutes.",
    ),
  meetLink: z
    .string()
    .min(1, "Meeting link is required.")
    .url("Please enter a valid URL."),
  message: optionalString(2000),
  timezone: z.string().min(1, "Timezone is required."),
  includeUserAsGuest: z.coerce.boolean().optional().default(true),
});

export type CreateBookingInput = z.infer<typeof createBookingSchema>;

// ─── Update Booking ─────────────────────────────────────────────────────────

export const updateBookingSchema = z.object({
  bookingId: idSchema,
  mailboxId: idSchema,
  toEmails: z
    .array(emailSchema)
    .min(1, "At least one recipient email is required.")
    .max(20, "Maximum 20 recipient emails allowed."),
  subject: optionalString(200),
  startTime: z
    .string()
    .min(1, "Start time is required.")
    .refine(
      (val) => !isNaN(Date.parse(val)),
      "Invalid date/time format.",
    ),
  duration: z.coerce
    .number()
    .refine(
      (val): val is BookingDuration => BOOKING_DURATIONS.includes(val as BookingDuration),
      "Duration must be 15, 30, 45, or 60 minutes.",
    ),
  meetLink: z
    .string()
    .min(1, "Meeting link is required.")
    .url("Please enter a valid URL."),
  message: optionalString(2000),
  timezone: z.string().min(1, "Timezone is required."),
  includeUserAsGuest: z.coerce.boolean().optional().default(true),
});

export type UpdateBookingInput = z.infer<typeof updateBookingSchema>;

// ─── Cancel Booking ─────────────────────────────────────────────────────────

export const cancelBookingSchema = z.object({
  bookingId: idSchema,
});

export type CancelBookingInput = z.infer<typeof cancelBookingSchema>;
