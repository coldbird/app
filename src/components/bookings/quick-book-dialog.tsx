"use client";

import { useState, useCallback, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { IconCalendarPlus } from "@tabler/icons-react";
import { BookingForm } from "@/components/bookings/booking-form";
import { getMailboxOptionsAction } from "@/actions/booking.actions";
import type { MailboxOption } from "@/types";

interface QuickBookDialogProps {
  /** Trigger variant — "icon" for header, "button" for page */
  readonly variant?: "icon" | "button";
}

export function QuickBookDialog({ variant = "icon" }: QuickBookDialogProps) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [mailboxOptions, setMailboxOptions] = useState<MailboxOption[]>([]);
  const [isLoadingMailboxes, startLoadTransition] = useTransition();

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      setOpen(nextOpen);
      if (nextOpen && mailboxOptions.length === 0) {
        startLoadTransition(async () => {
          const result = await getMailboxOptionsAction();
          if (result.success && result.data) {
            setMailboxOptions(result.data);
          }
        });
      }
    },
    [mailboxOptions.length],
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogTrigger asChild>
        {variant === "icon" ? (
          <Button variant="ghost" size="icon" className="size-8">
            <IconCalendarPlus className="size-4" />
            <span className="sr-only">Quick Book</span>
          </Button>
        ) : (
          <Button>
            <IconCalendarPlus className="mr-2 size-4" />
            New Booking
          </Button>
        )}
      </DialogTrigger>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Book a Meeting</DialogTitle>
          <DialogDescription>
            Send a calendar invite directly from your mailbox.
          </DialogDescription>
        </DialogHeader>
        {isLoadingMailboxes ? (
          <div className="flex items-center justify-center py-8 text-sm text-muted-foreground">
            Loading mailboxes...
          </div>
        ) : (
          <BookingForm
            mailboxOptions={mailboxOptions}
            onSuccess={() => {
              setOpen(false);
              router.refresh();
            }}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
