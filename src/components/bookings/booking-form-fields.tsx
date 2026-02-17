"use client";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { Calendar } from "@/components/ui/calendar";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { FieldError } from "@/components/shared";
import {
  IconCheck,
  IconSelector,
  IconCalendar,
  IconX,
  IconMail,
  IconPlus,
} from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { BOOKING_DURATIONS } from "@/lib/validators/booking";
import { getTimezoneList } from "@/hooks/use-booking-form";
import type { MailboxOption } from "@/types";
import { toast } from "sonner";

// ─── From Email ─────────────────────────────────────────────────────────────

interface FromEmailFieldProps {
  readonly mailboxOptions: readonly MailboxOption[];
  readonly mailboxId: string;
  readonly mailboxOpen: boolean;
  readonly onMailboxIdChange: (id: string) => void;
  readonly onMailboxOpenChange: (open: boolean) => void;
  readonly selectedMailbox: MailboxOption | undefined;
  readonly fieldErrors?: string[];
}

export function FromEmailField({
  mailboxOptions,
  mailboxId,
  mailboxOpen,
  onMailboxIdChange,
  onMailboxOpenChange,
  selectedMailbox,
  fieldErrors,
}: FromEmailFieldProps) {
  return (
    <div className="space-y-2">
      <Label>From Email *</Label>
      <Popover open={mailboxOpen} onOpenChange={onMailboxOpenChange}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={mailboxOpen}
            className="w-full justify-between font-normal"
            type="button"
          >
            <span className="flex items-center gap-2 truncate">
              <IconMail className="size-4 shrink-0 text-muted-foreground" />
              {selectedMailbox ? selectedMailbox.emailAddress : "Select a mailbox..."}
            </span>
            <IconSelector className="ml-1 size-3.5 shrink-0 text-muted-foreground" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-full p-0" align="start">
          <Command>
            <CommandInput placeholder="Search mailboxes..." />
            <CommandList>
              <CommandEmpty>No mailbox found.</CommandEmpty>
              <CommandGroup>
                {mailboxOptions.map((m) => (
                  <CommandItem
                    key={m.id}
                    value={m.emailAddress}
                    onSelect={() => {
                      onMailboxIdChange(m.id);
                      onMailboxOpenChange(false);
                    }}
                  >
                    <IconCheck
                      className={cn("mr-2 size-3.5", mailboxId === m.id ? "opacity-100" : "opacity-0")}
                    />
                    {m.emailAddress}
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>
      <input type="hidden" name="mailboxId" value={mailboxId} />
      <FieldError errors={fieldErrors} />
    </div>
  );
}

// ─── To Emails ──────────────────────────────────────────────────────────────

interface ToEmailsFieldProps {
  readonly toEmails: string[];
  readonly emailInput: string;
  readonly onToEmailsChange: (emails: string[]) => void;
  readonly onEmailInputChange: (value: string) => void;
  readonly fieldErrors?: string[];
}

export function ToEmailsField({
  toEmails,
  emailInput,
  onToEmailsChange,
  onEmailInputChange,
  fieldErrors,
}: ToEmailsFieldProps) {
  function addEmail() {
    const trimmed = emailInput.trim().toLowerCase();
    if (!trimmed) return;
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(trimmed)) {
      toast.error("Please enter a valid email address.");
      return;
    }
    if (toEmails.includes(trimmed)) {
      toast.error("Email already added.");
      return;
    }
    onToEmailsChange([...toEmails, trimmed]);
    onEmailInputChange("");
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" || e.key === ",") {
      e.preventDefault();
      addEmail();
    }
  }

  return (
    <div className="space-y-2">
      <Label>To Email(s) *</Label>
      <div className="flex gap-2">
        <Input
          placeholder="Enter email and press Enter"
          value={emailInput}
          onChange={(e) => onEmailInputChange(e.target.value)}
          onKeyDown={handleKeyDown}
          type="email"
        />
        <Button type="button" variant="outline" onClick={addEmail} size="icon" className="shrink-0">
          <IconPlus className="size-4" />
        </Button>
      </div>
      {toEmails.length > 0 && (
        <div className="flex flex-wrap gap-1.5 pt-1">
          {toEmails.map((email) => (
            <Badge key={email} variant="secondary" className="gap-1 pr-1">
              {email}
              <button
                type="button"
                onClick={() => onToEmailsChange(toEmails.filter((e) => e !== email))}
                className="ml-0.5 rounded-full p-0.5 hover:bg-muted-foreground/20"
              >
                <IconX className="size-3" />
              </button>
            </Badge>
          ))}
        </div>
      )}
      <FieldError errors={fieldErrors} />
    </div>
  );
}

// ─── Date & Time ────────────────────────────────────────────────────────────

interface DateTimeFieldProps {
  readonly selectedDate: Date | undefined;
  readonly hour: string;
  readonly minute: string;
  readonly onDateChange: (date: Date | undefined) => void;
  readonly onHourChange: (hour: string) => void;
  readonly onMinuteChange: (minute: string) => void;
  readonly fieldErrors?: string[];
}

export function DateTimeField({
  selectedDate,
  hour,
  minute,
  onDateChange,
  onHourChange,
  onMinuteChange,
  fieldErrors,
}: DateTimeFieldProps) {
  return (
    <>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Date *</Label>
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="outline"
                className={cn("w-full justify-start font-normal", !selectedDate && "text-muted-foreground")}
                type="button"
              >
                <IconCalendar className="mr-2 size-4" />
                {selectedDate
                  ? selectedDate.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })
                  : "Pick a date"}
              </Button>
            </PopoverTrigger>
            <PopoverContent className="w-auto p-0" align="start">
              <Calendar
                mode="single"
                selected={selectedDate}
                onSelect={onDateChange}
                disabled={(date) => date < new Date(new Date().setHours(0, 0, 0, 0))}
              />
            </PopoverContent>
          </Popover>
        </div>
        <div className="space-y-2">
          <Label>Time *</Label>
          <div className="flex gap-2">
            <Select value={hour} onValueChange={onHourChange}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="HH" />
              </SelectTrigger>
              <SelectContent>
                {Array.from({ length: 24 }, (_, i) => (
                  <SelectItem key={i} value={i.toString()}>
                    {i.toString().padStart(2, "0")}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <span className="flex items-center text-muted-foreground">:</span>
            <Select value={minute} onValueChange={onMinuteChange}>
              <SelectTrigger className="flex-1">
                <SelectValue placeholder="MM" />
              </SelectTrigger>
              <SelectContent>
                {["00", "15", "30", "45"].map((m) => (
                  <SelectItem key={m} value={m}>
                    {m}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>
      <FieldError errors={fieldErrors} />
    </>
  );
}

// ─── Timezone & Duration ────────────────────────────────────────────────────

interface TimezoneDurationFieldProps {
  readonly timezone: string;
  readonly duration: string;
  readonly onTimezoneChange: (tz: string) => void;
  readonly onDurationChange: (d: string) => void;
}

export function TimezoneDurationField({
  timezone,
  duration,
  onTimezoneChange,
  onDurationChange,
}: TimezoneDurationFieldProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <div className="space-y-2">
        <Label>Timezone</Label>
        <Select value={timezone} onValueChange={onTimezoneChange}>
          <SelectTrigger>
            <SelectValue placeholder="Select timezone" />
          </SelectTrigger>
          <SelectContent>
            {getTimezoneList().map((tz) => (
              <SelectItem key={tz} value={tz}>
                {tz.replace(/_/g, " ")}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="timezone" value={timezone} />
      </div>
      <div className="space-y-2">
        <Label>Duration</Label>
        <Select value={duration} onValueChange={onDurationChange}>
          <SelectTrigger>
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {BOOKING_DURATIONS.map((d) => (
              <SelectItem key={d} value={d.toString()}>
                {d} minutes
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <input type="hidden" name="duration" value={duration} />
      </div>
    </div>
  );
}

// ─── Meeting Details ────────────────────────────────────────────────────────

interface MeetingDetailsFieldProps {
  readonly meetLink: string;
  readonly subject: string;
  readonly message: string;
  readonly includeUserAsGuest: boolean;
  readonly onMeetLinkChange: (v: string) => void;
  readonly onMeetLinkManualEdit: () => void;
  readonly onSubjectChange: (v: string) => void;
  readonly onSubjectManualEdit: () => void;
  readonly onMessageChange: (v: string) => void;
  readonly onIncludeGuestChange: (checked: boolean) => void;
  readonly meetLinkErrors?: string[];
  readonly subjectErrors?: string[];
  readonly messageErrors?: string[];
}

export function MeetingDetailsField({
  meetLink,
  subject,
  message,
  includeUserAsGuest,
  onMeetLinkChange,
  onMeetLinkManualEdit,
  onSubjectChange,
  onSubjectManualEdit,
  onMessageChange,
  onIncludeGuestChange,
  meetLinkErrors,
  subjectErrors,
  messageErrors,
}: MeetingDetailsFieldProps) {
  return (
    <>
      <div className="space-y-2">
        <Label>Meeting Link *</Label>
        <Input
          name="meetLink"
          placeholder="https://meet.jit.si/meeting-..."
          value={meetLink}
          onChange={(e) => {
            onMeetLinkChange(e.target.value);
            onMeetLinkManualEdit();
          }}
        />
        <FieldError errors={meetLinkErrors} />
      </div>

      <div className="space-y-2">
        <Label>Subject</Label>
        <Input
          name="subject"
          placeholder="Auto-generated from meeting details"
          value={subject}
          onChange={(e) => {
            onSubjectChange(e.target.value);
            onSubjectManualEdit();
          }}
        />
        <FieldError errors={subjectErrors} />
      </div>

      <div className="space-y-2">
        <Label>Message (optional)</Label>
        <Textarea
          name="message"
          placeholder="Add a custom message to include in the invite..."
          value={message}
          onChange={(e) => onMessageChange(e.target.value)}
          rows={3}
        />
        <FieldError errors={messageErrors} />
      </div>

      <div className="flex items-center space-x-2">
        <Checkbox
          id="includeUserAsGuest"
          checked={includeUserAsGuest}
          onCheckedChange={(checked) => onIncludeGuestChange(checked === true)}
        />
        <label
          htmlFor="includeUserAsGuest"
          className="cursor-pointer text-sm leading-none font-medium peer-disabled:cursor-not-allowed peer-disabled:opacity-70"
        >
          Add me as a guest
        </label>
      </div>
    </>
  );
}
