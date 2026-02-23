"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { BookingForm } from "@/components/bookings/booking-form";
import type { BookingRow, MailboxOption } from "@/types";

interface EditBookingDialogProps {
  readonly booking: BookingRow;
  readonly mailboxOptions: readonly MailboxOption[];
  readonly open: boolean;
  readonly onOpenChange: (open: boolean) => void;
  readonly onSuccess?: () => void;
}

export function EditBookingDialog({
  booking,
  mailboxOptions,
  open,
  onOpenChange,
  onSuccess,
}: EditBookingDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Edit Booking</DialogTitle>
          <DialogDescription>
            Update the meeting details. A new invite will be sent to all attendees.
          </DialogDescription>
        </DialogHeader>
        <BookingForm
          mailboxOptions={[...mailboxOptions]}
          initialData={booking}
          onSuccess={() => {
            onOpenChange(false);
            if (onSuccess) onSuccess();
          }}
        />
      </DialogContent>
    </Dialog>
  );
}
