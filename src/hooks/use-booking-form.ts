"use client";

import { useState, useEffect, useCallback } from "react";
import type { BookingRow, MailboxOption } from "@/types";

// ─── Constants ──────────────────────────────────────────────────────────────

const COMMON_TIMEZONES = [
  "America/New_York",
  "America/Chicago",
  "America/Denver",
  "America/Los_Angeles",
  "America/Toronto",
  "America/Sao_Paulo",
  "Europe/London",
  "Europe/Paris",
  "Europe/Berlin",
  "Europe/Moscow",
  "Asia/Dubai",
  "Asia/Kolkata",
  "Asia/Shanghai",
  "Asia/Tokyo",
  "Asia/Singapore",
  "Australia/Sydney",
  "Pacific/Auckland",
] as const;

export function getTimezoneList(): string[] {
  const userTz = Intl.DateTimeFormat().resolvedOptions().timeZone;
  const list = [...COMMON_TIMEZONES] as string[];
  if (!list.includes(userTz)) {
    list.unshift(userTz);
  }
  return list;
}

export function removeAllSpecialCharacters(value: string): string {
  return value.replace(/[^a-zA-Z0-9]/g, "").toLowerCase();
}

// ─── Hook ───────────────────────────────────────────────────────────────────

interface UseBookingFormOptions {
  readonly mailboxOptions: readonly MailboxOption[];
  readonly initialData?: BookingRow;
}

export function useBookingForm({ mailboxOptions, initialData }: UseBookingFormOptions) {
  const isEdit = !!initialData;
  const now = new Date();
  const tomorrow = new Date(now);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const [mailboxId, setMailboxId] = useState(initialData?.mailboxId ?? "");
  const [mailboxOpen, setMailboxOpen] = useState(false);
  const [toEmails, setToEmails] = useState<string[]>(
    initialData?.attendeeEmails ? [...initialData.attendeeEmails] : [],
  );
  const [emailInput, setEmailInput] = useState("");
  const [subjectManuallyEdited, setSubjectManuallyEdited] = useState(isEdit);
  const [subject, setSubject] = useState(initialData?.subject ?? "");
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(
    initialData ? new Date(initialData.startTime) : tomorrow,
  );
  const [hour, setHour] = useState(
    initialData
      ? new Date(initialData.startTime).getHours().toString()
      : now.getHours().toString(),
  );
  const [minute, setMinute] = useState(
    initialData
      ? new Date(initialData.startTime).getMinutes().toString().padStart(2, "0")
      : "00",
  );
  const [duration, setDuration] = useState(initialData?.duration?.toString() ?? "30");
  const [meetLink, setMeetLink] = useState(initialData?.meetLink ?? "");
  const [meetLinkManuallyEdited, setMeetLinkManuallyEdited] = useState(isEdit);
  const [message, setMessage] = useState(
    initialData?.message ??
      "Hi,\n\nI hope this message finds you well. I would like to invite you to a brief meeting to discuss a few topics of mutual interest.\n\nPlease find the meeting details and calendar invite attached. Feel free to reach out if you have any questions or need to reschedule.\n\nBest regards",
  );
  const [timezone, setTimezone] = useState(
    initialData?.timezone ?? Intl.DateTimeFormat().resolvedOptions().timeZone,
  );
  const [includeUserAsGuest, setIncludeUserAsGuest] = useState(
    initialData?.includeUserAsGuest ?? true,
  );

  const selectedMailbox = mailboxOptions.find((m) => m.id === mailboxId);

  // Auto-generate subject
  useEffect(() => {
    if (subjectManuallyEdited) return;
    const email = selectedMailbox?.emailAddress ?? "";
    const senderName =
      email
        .split("@")[0]
        ?.replace(/[._-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()) ?? "";
    const companyDomain =
      email
        .split("@")[1]
        ?.split(".")[0]
        ?.replace(/[._-]/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase()) ?? "";

    if (!selectedDate || !hour || !email) {
      setSubject("");
      return;
    }

    const startDt = new Date(selectedDate);
    startDt.setHours(parseInt(hour, 10), parseInt(minute, 10), 0, 0);
    const endDt = new Date(startDt.getTime() + parseInt(duration, 10) * 60_000);

    const dateStr = startDt.toLocaleDateString("en-US", {
      weekday: "short",
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: timezone,
    });
    const startTimeStr = startDt
      .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: timezone })
      .toLowerCase();
    const endTimeStr = endDt
      .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true, timeZone: timezone })
      .toLowerCase();
    const tzAbbr =
      new Intl.DateTimeFormat("en-US", { timeZone: timezone, timeZoneName: "short" })
        .formatToParts(startDt)
        .find((p) => p.type === "timeZoneName")?.value ?? timezone;

    setSubject(`Invitation from ${senderName}: ${companyDomain} @ ${dateStr} ${startTimeStr} - ${endTimeStr} (${tzAbbr})`);
  }, [mailboxId, selectedDate, hour, minute, duration, timezone, selectedMailbox, subjectManuallyEdited]);

  // Auto-generate Jitsi meeting link
  useEffect(() => {
    if (meetLinkManuallyEdited) return;
    const email = selectedMailbox?.emailAddress ?? "";
    if (!email) {
      setMeetLink("");
      return;
    }
    setMeetLink(`https://meet.jit.si/meeting-${removeAllSpecialCharacters(email)}`);
  }, [mailboxId, selectedMailbox, meetLinkManuallyEdited]);

  // Build start time ISO string
  const getStartTimeISO = useCallback((): string => {
    if (!selectedDate || !hour) return "";
    const dt = new Date(selectedDate);
    dt.setHours(parseInt(hour, 10), parseInt(minute, 10), 0, 0);
    return dt.toISOString();
  }, [selectedDate, hour, minute]);

  return {
    isEdit,
    mailboxId,
    setMailboxId,
    mailboxOpen,
    setMailboxOpen,
    toEmails,
    setToEmails,
    emailInput,
    setEmailInput,
    subject,
    setSubject,
    setSubjectManuallyEdited,
    selectedDate,
    setSelectedDate,
    hour,
    setHour,
    minute,
    setMinute,
    duration,
    setDuration,
    meetLink,
    setMeetLink,
    setMeetLinkManuallyEdited,
    message,
    setMessage,
    timezone,
    setTimezone,
    includeUserAsGuest,
    setIncludeUserAsGuest,
    selectedMailbox,
    getStartTimeISO,
  } as const;
}
