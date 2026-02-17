"use client";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  TableCell,
  TableRow,
} from "@/components/ui/table";
import {
  IconEdit,
  IconX,
  IconExternalLink,
} from "@tabler/icons-react";
import type { BookingRow } from "@/types";

// ─── Status Badge ───────────────────────────────────────────────────────────

export function BookingStatusBadge({ status }: { readonly status: string }) {
  switch (status) {
    case "SCHEDULED":
      return <Badge variant="default" className="bg-green-600">Scheduled</Badge>;
    case "UPDATED":
      return <Badge variant="default" className="bg-blue-600">Updated</Badge>;
    case "CANCELLED":
      return <Badge variant="secondary" className="text-muted-foreground line-through">Cancelled</Badge>;
    default:
      return <Badge variant="outline">{status}</Badge>;
  }
}

// ─── Date Formatting ────────────────────────────────────────────────────────

export function formatBookingDateTime(isoString: string, tz: string): string {
  try {
    return new Date(isoString).toLocaleString("en-US", {
      timeZone: tz,
      month: "short",
      day: "numeric",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
    });
  } catch {
    return new Date(isoString).toLocaleString();
  }
}

// ─── Table Row ──────────────────────────────────────────────────────────────

interface BookingTableRowProps {
  readonly booking: BookingRow;
  readonly onEdit: (booking: BookingRow) => void;
  readonly onCancel: (booking: BookingRow) => void;
}

export function BookingTableRow({ booking, onEdit, onCancel }: BookingTableRowProps) {
  return (
    <TableRow>
      <TableCell className="max-w-[200px] truncate font-medium">
        {booking.subject}
      </TableCell>
      <TableCell className="max-w-[180px] truncate text-sm text-muted-foreground">
        {booking.fromEmail}
      </TableCell>
      <TableCell className="max-w-[200px]">
        <div className="flex flex-wrap gap-1">
          {booking.attendeeEmails.slice(0, 2).map((email) => (
            <Badge key={email} variant="outline" className="text-xs">
              {email}
            </Badge>
          ))}
          {booking.attendeeEmails.length > 2 && (
            <Badge variant="outline" className="text-xs">
              +{booking.attendeeEmails.length - 2}
            </Badge>
          )}
        </div>
      </TableCell>
      <TableCell className="whitespace-nowrap text-sm">
        {formatBookingDateTime(booking.startTime, booking.timezone)}
      </TableCell>
      <TableCell className="text-sm">
        {booking.duration} min
      </TableCell>
      <TableCell>
        <BookingStatusBadge status={booking.status} />
      </TableCell>
      <TableCell className="text-right">
        <div className="flex items-center justify-end gap-1">
          <Button variant="ghost" size="icon" className="size-8" asChild>
            <a href={booking.meetLink} target="_blank" rel="noopener noreferrer">
              <IconExternalLink className="size-4" />
              <span className="sr-only">Open meet link</span>
            </a>
          </Button>
          {booking.status !== "CANCELLED" && (
            <>
              <Button
                variant="ghost"
                size="icon"
                className="size-8"
                onClick={() => onEdit(booking)}
              >
                <IconEdit className="size-4" />
                <span className="sr-only">Edit</span>
              </Button>
              <Button
                variant="ghost"
                size="icon"
                className="size-8 text-destructive hover:text-destructive"
                onClick={() => onCancel(booking)}
              >
                <IconX className="size-4" />
                <span className="sr-only">Cancel</span>
              </Button>
            </>
          )}
        </div>
      </TableCell>
    </TableRow>
  );
}
