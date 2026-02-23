"use client";

import { useActionState, useEffect } from "react";
import { FormErrorBanner, SubmitButton } from "@/components/shared";
import { createBookingAction, updateBookingAction } from "@/actions/booking.actions";
import { useBookingForm } from "@/hooks/use-booking-form";
import {
  FromEmailField,
  ToEmailsField,
  DateTimeField,
  TimezoneDurationField,
  MeetingDetailsField,
} from "@/components/bookings/booking-form-fields";
import type { ActionResult, BookingRow, MailboxOption } from "@/types";
import { toast } from "sonner";

// ─── Props ──────────────────────────────────────────────────────────────────

interface BookingFormProps {
  readonly mailboxOptions: readonly MailboxOption[];
  readonly onSuccess?: () => void;
  readonly initialData?: BookingRow;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function BookingForm({ mailboxOptions, onSuccess, initialData }: BookingFormProps) {
  const form = useBookingForm({ mailboxOptions, initialData });

  const serverAction = form.isEdit ? updateBookingAction : createBookingAction;
  const [state, formAction, isPending] = useActionState(
    async (prev: ActionResult<BookingRow>, formData: FormData) => {
      const result = await serverAction(prev, formData);
      if (result.success) onSuccess?.();
      return result;
    },
    { success: false } as ActionResult<BookingRow>,
  );

  useEffect(() => {
    if (state.success) {
      toast.success(form.isEdit ? "Booking updated and invite sent!" : "Booking created and invite sent!");
      if (state.error) toast.warning(state.error);
    }
  }, [state, form.isEdit]);

  return (
    <form
      action={(formData) => {
        formData.set("toEmails", JSON.stringify(form.toEmails));
        formData.set("startTime", form.getStartTimeISO());
        formData.set("includeUserAsGuest", form.includeUserAsGuest ? "true" : "false");
        if (form.isEdit && initialData) {
          formData.set("bookingId", initialData.id);
        }
        return formAction(formData);
      }}
      className="space-y-4"
    >
      <FormErrorBanner state={state as ActionResult} />

      <FromEmailField
        mailboxOptions={mailboxOptions}
        mailboxId={form.mailboxId}
        mailboxOpen={form.mailboxOpen}
        onMailboxIdChange={form.setMailboxId}
        onMailboxOpenChange={form.setMailboxOpen}
        selectedMailbox={form.selectedMailbox}
        fieldErrors={state.fieldErrors?.mailboxId}
      />

      <ToEmailsField
        toEmails={form.toEmails}
        emailInput={form.emailInput}
        onToEmailsChange={form.setToEmails}
        onEmailInputChange={form.setEmailInput}
        fieldErrors={state.fieldErrors?.toEmails}
      />

      <DateTimeField
        selectedDate={form.selectedDate}
        hour={form.hour}
        minute={form.minute}
        onDateChange={form.setSelectedDate}
        onHourChange={form.setHour}
        onMinuteChange={form.setMinute}
        fieldErrors={state.fieldErrors?.startTime}
      />

      <TimezoneDurationField
        timezone={form.timezone}
        duration={form.duration}
        onTimezoneChange={form.setTimezone}
        onDurationChange={form.setDuration}
      />

      <MeetingDetailsField
        meetLink={form.meetLink}
        subject={form.subject}
        message={form.message}
        includeUserAsGuest={form.includeUserAsGuest}
        onMeetLinkChange={form.setMeetLink}
        onMeetLinkManualEdit={() => form.setMeetLinkManuallyEdited(true)}
        onSubjectChange={form.setSubject}
        onSubjectManualEdit={() => form.setSubjectManuallyEdited(true)}
        onMessageChange={form.setMessage}
        onIncludeGuestChange={form.setIncludeUserAsGuest}
        meetLinkErrors={state.fieldErrors?.meetLink}
        subjectErrors={state.fieldErrors?.subject}
        messageErrors={state.fieldErrors?.message}
      />

      <SubmitButton isPending={isPending} fullWidth>
        {form.isEdit ? "Update & Resend Invite" : "Send Invite"}
      </SubmitButton>
    </form>
  );
}
