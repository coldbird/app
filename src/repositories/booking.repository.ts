import { prisma } from "@/lib/db";
import type { BookingStatus } from "@/prisma/enums";

const PAGE_SIZE = 20;

// ─── Includes ───────────────────────────────────────────────────────────────

const BOOKING_LIST_INCLUDE = {
  attendees: { select: { id: true, email: true } },
  mailbox: { select: { id: true, emailAddress: true } },
} as const;

// ─── Create ─────────────────────────────────────────────────────────────────

interface CreateBookingData {
  readonly userId: string;
  readonly mailboxId: string;
  readonly subject: string;
  readonly meetLink: string;
  readonly message?: string | null;
  readonly startTime: Date;
  readonly duration: number;
  readonly timezone: string;
  readonly includeUserAsGuest: boolean;
  readonly icsUid: string;
  readonly attendeeEmails: readonly string[];
}

export async function createBooking(data: CreateBookingData) {
  return prisma.booking.create({
    data: {
      userId: data.userId,
      mailboxId: data.mailboxId,
      subject: data.subject,
      meetLink: data.meetLink,
      message: data.message ?? null,
      startTime: data.startTime,
      duration: data.duration,
      timezone: data.timezone,
      includeUserAsGuest: data.includeUserAsGuest,
      icsUid: data.icsUid,
      attendees: {
        createMany: {
          data: data.attendeeEmails.map((email) => ({ email })),
        },
      },
    },
    include: BOOKING_LIST_INCLUDE,
  });
}

// ─── Read ───────────────────────────────────────────────────────────────────

export async function findBookingById(id: string, userId: string) {
  return prisma.booking.findFirst({
    where: { id, userId },
    include: BOOKING_LIST_INCLUDE,
  });
}

interface BookingListFilters {
  readonly userId: string;
  readonly status?: BookingStatus;
  readonly page?: number;
}

export async function findBookingsByUser(filters: BookingListFilters) {
  const page = filters.page ?? 1;
  const skip = (page - 1) * PAGE_SIZE;

  const where = {
    userId: filters.userId,
    ...(filters.status ? { status: filters.status } : {}),
  };

  const [items, total] = await Promise.all([
    prisma.booking.findMany({
      where,
      include: BOOKING_LIST_INCLUDE,
      orderBy: { startTime: "desc" },
      take: PAGE_SIZE,
      skip,
    }),
    prisma.booking.count({ where }),
  ]);

  return { items, total, page, pageSize: PAGE_SIZE };
}

// ─── Update ─────────────────────────────────────────────────────────────────

interface UpdateBookingData {
  readonly mailboxId: string;
  readonly subject: string;
  readonly meetLink: string;
  readonly message?: string | null;
  readonly startTime: Date;
  readonly duration: number;
  readonly timezone: string;
  readonly includeUserAsGuest: boolean;
  readonly attendeeEmails: readonly string[];
}

export async function updateBooking(
  id: string,
  userId: string,
  data: UpdateBookingData,
) {
  // Delete old attendees and create new ones in a transaction
  return prisma.$transaction(async (tx) => {
    await tx.bookingAttendee.deleteMany({ where: { bookingId: id } });

    return tx.booking.update({
      where: { id, userId },
      data: {
        mailboxId: data.mailboxId,
        subject: data.subject,
        meetLink: data.meetLink,
        message: data.message ?? null,
        startTime: data.startTime,
        duration: data.duration,
        timezone: data.timezone,
        includeUserAsGuest: data.includeUserAsGuest,
        status: "UPDATED",
        sequence: { increment: 1 },
        attendees: {
          createMany: {
            data: data.attendeeEmails.map((email) => ({ email })),
          },
        },
      },
      include: BOOKING_LIST_INCLUDE,
    });
  });
}

// ─── Cancel ─────────────────────────────────────────────────────────────────

export async function cancelBooking(id: string, userId: string) {
  return prisma.booking.update({
    where: { id, userId },
    data: {
      status: "CANCELLED",
      cancelledAt: new Date(),
      sequence: { increment: 1 },
    },
    include: BOOKING_LIST_INCLUDE,
  });
}
