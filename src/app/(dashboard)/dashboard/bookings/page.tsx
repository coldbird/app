import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findBookingsByUser } from "@/repositories/booking.repository";
import { BookingListClient } from "@/components/bookings/booking-list-client";
import { serializeForClient } from "@/lib/utils";
import type { BookingRow } from "@/types";

interface BookingsPageProps {
  searchParams: Promise<{
    page?: string;
  }>;
}

export default async function BookingsPage({ searchParams }: BookingsPageProps) {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const params = await searchParams;

  const page = Math.max(1, parseInt(params.page ?? "1", 10) || 1);

  const result = await findBookingsByUser({ userId, page });

  // Map to BookingRow shape for serialization
  const bookingRows: BookingRow[] = result.items.map((b) => ({
    id: b.id,
    subject: b.subject,
    fromEmail: b.mailbox.emailAddress,
    mailboxId: b.mailboxId,
    attendeeEmails: b.attendees.map((a) => a.email),
    startTime: b.startTime.toISOString(),
    duration: b.duration,
    timezone: b.timezone,
    meetLink: b.meetLink,
    message: b.message,
    status: b.status,
    includeUserAsGuest: b.includeUserAsGuest,
    createdAt: b.createdAt.toISOString(),
    cancelledAt: b.cancelledAt?.toISOString() ?? null,
  }));

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <BookingListClient
        bookings={serializeForClient(bookingRows)}
        total={result.total}
        page={result.page}
        pageSize={result.pageSize}
      />
    </div>
  );
}
