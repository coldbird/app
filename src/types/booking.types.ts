// Booking-related types for UI components

export { BookingStatus } from "@/prisma/enums";
export type { BookingStatus as BookingStatusType } from "@/prisma/enums";

import { BookingStatus } from "@/prisma/enums";
export const BOOKING_STATUS = BookingStatus;

/** Lightweight mailbox option for booking form combobox */
export interface MailboxOption {
  readonly id: string;
  readonly emailAddress: string;
}

/** Flat booking row used in list/table views */
export interface BookingRow {
  readonly id: string;
  readonly subject: string;
  readonly fromEmail: string;
  readonly mailboxId: string;
  readonly attendeeEmails: readonly string[];
  readonly startTime: string;
  readonly duration: number;
  readonly timezone: string;
  readonly meetLink: string;
  readonly message: string | null;
  readonly status: string;
  readonly includeUserAsGuest: boolean;
  readonly createdAt: string;
  readonly cancelledAt: string | null;
}

/** Booking detail for edit form (same shape but used for pre-filling) */
export interface BookingDetail {
  readonly id: string;
  readonly subject: string;
  readonly fromEmail: string;
  readonly mailboxId: string;
  readonly attendeeEmails: readonly string[];
  readonly startTime: string;
  readonly duration: number;
  readonly timezone: string;
  readonly meetLink: string;
  readonly message: string | null;
  readonly status: string;
  readonly includeUserAsGuest: boolean;
  readonly icsUid: string;
  readonly sequence: number;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly cancelledAt: string | null;
}
