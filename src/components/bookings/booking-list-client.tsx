"use client";

import { useState, useEffect } from "react";
import { boolText } from "@/lib/utils";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  PageHeader,
  EmptyState,
  Pagination,
  ConfirmDeleteDialog,
} from "@/components/shared";
import { QuickBookDialog } from "@/components/bookings/quick-book-dialog";
import { EditBookingDialog } from "@/components/bookings/edit-booking-dialog";
import { BookingTableRow } from "@/components/bookings/booking-table-row";
import { IconCalendarEvent } from "@tabler/icons-react";
import { cancelBookingAction, getMailboxOptionsAction } from "@/actions/booking.actions";
import { useServerAction } from "@/hooks/use-server-action";
import type { BookingRow, MailboxOption } from "@/types";

// ─── Props ──────────────────────────────────────────────────────────────────

interface BookingListClientProps {
  readonly bookings: readonly BookingRow[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function BookingListClient({ bookings, total, page, pageSize }: BookingListClientProps) {
  const [cancelOpen, setCancelOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState<BookingRow | null>(null);
  const [editOpen, setEditOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<BookingRow | null>(null);
  const [mailboxOptions, setMailboxOptions] = useState<MailboxOption[]>([]);
  const router = useRouter();

  useEffect(() => {
    if (editOpen && mailboxOptions.length === 0) {
      getMailboxOptionsAction().then((result) => {
        if (result.success && result.data) setMailboxOptions(result.data);
      });
    }
  }, [editOpen, mailboxOptions.length]);

  const { execute: executeCancel, isPending: isCancelling } = useServerAction({
    successMessage: "Booking cancelled and cancellation sent.",
    onSuccess: () => {
      setCancelOpen(false);
      setCancelTarget(null);
      router.refresh();
    },
  });

  function handleEditSuccess() {
    setEditOpen(false);
    setEditTarget(null);
    router.refresh();
  }

  if (bookings.length === 0 && page === 1) {
    return (
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <PageHeader title="Bookings" description="Book calls and send calendar invites from your mailbox.">
          <QuickBookDialog variant="button" />
        </PageHeader>
        <div className="px-4 lg:px-6">
          <EmptyState
            icon={<IconCalendarEvent className="size-8 text-muted-foreground" />}
            title="No bookings yet"
            description="Create your first booking to send a meeting invite directly from your mailbox."
          />
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
      <PageHeader title="Bookings" description="Book calls and send calendar invites from your mailbox.">
        <QuickBookDialog variant="button" />
      </PageHeader>

      <div className="px-4 lg:px-6">
        <div className="rounded-md border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Subject</TableHead>
                <TableHead>From</TableHead>
                <TableHead>To</TableHead>
                <TableHead>Date & Time</TableHead>
                <TableHead>Duration</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {bookings.map((booking) => (
                <BookingTableRow
                  key={booking.id}
                  booking={booking}
                  onEdit={(b) => {
                    setEditTarget(b);
                    setEditOpen(true);
                  }}
                  onCancel={(b) => {
                    setCancelTarget(b);
                    setCancelOpen(true);
                  }}
                />
              ))}
            </TableBody>
          </Table>
        </div>

        {total > pageSize && (
          <div className="mt-4">
            <Pagination
              page={page}
              pageSize={pageSize}
              total={total}
              onPageChange={(p) => router.push(`/dashboard/bookings?page=${p}`)}
            />
          </div>
        )}
      </div>

      {cancelTarget && (
        <ConfirmDeleteDialog
          open={cancelOpen}
          onOpenChange={setCancelOpen}
          title="Cancel this booking?"
          description={`This will cancel "${cancelTarget.subject}" and send a cancellation email to all attendees.`}
          onConfirm={() => executeCancel(() => cancelBookingAction(cancelTarget.id))}
          isPending={isCancelling}
          confirmLabel={boolText(isCancelling, "Cancelling...", "Cancel Booking")}
        />
      )}

      {editTarget && (
        <EditBookingDialog
          booking={editTarget}
          mailboxOptions={mailboxOptions}
          open={editOpen}
          onOpenChange={(v) => {
            setEditOpen(v);
            if (!v) setEditTarget(null);
          }}
          onSuccess={handleEditSuccess}
        />
      )}
    </div>
  );
}
