"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconLoader2, IconArrowRight, IconCircleCheck } from "@tabler/icons-react";
import { toast } from "sonner";
import { sendPhoneOtpAction, verifyPhoneOtpAction } from "@/actions/onboarding.actions";

interface PhoneStepProps {
  readonly onAdvance: () => void;
}

export function PhoneStep({ onAdvance }: PhoneStepProps) {
  const [phone, setPhone] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [verified, setVerified] = useState(false);
  const [isPending, startTransition] = useTransition();
  const otpInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (otpSent && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [otpSent]);

  function handleSendOtp() {
    if (phone.length < 10) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    startTransition(async () => {
      const result = await sendPhoneOtpAction({ phone });
      if (result.success) {
        setOtpSent(true);
        toast.success("Verification code sent!");
      } else {
        toast.error(result.error ?? "Failed to send OTP.");
      }
    });
  }

  function handleVerifyOtp(code: string) {
    if (code.length !== 6) return;
    startTransition(async () => {
      const result = await verifyPhoneOtpAction({ phone, otp: code });
      if (result.success) {
        setVerified(true);
        toast.success("Phone verified!");
        setTimeout(onAdvance, 500);
      } else {
        toast.error(result.error ?? "Invalid code.");
        setOtp("");
      }
    });
  }

  function handleOtpChange(value: string) {
    const digits = value.replace(/\D/g, "").slice(0, 6);
    setOtp(digits);
    if (digits.length === 6) {
      handleVerifyOtp(digits);
    }
  }

  if (verified) {
    return (
      <div className="flex flex-col items-center gap-4 py-8">
        <IconCircleCheck className="size-16 text-green-500" />
        <p className="text-lg font-medium">Phone verified!</p>
      </div>
    );
  }

  if (otpSent) {
    return (
      <div className="space-y-4">
        <p className="text-sm text-muted-foreground">
          We sent a 6-digit code to <span className="font-medium text-foreground">{phone}</span>
        </p>
        <Input
          ref={otpInputRef}
          type="text"
          inputMode="numeric"
          maxLength={6}
          value={otp}
          onChange={(e) => handleOtpChange(e.target.value)}
          placeholder="Enter 6-digit code"
          className="text-center text-2xl tracking-[0.5em]"
          disabled={isPending}
        />
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => { setOtpSent(false); setOtp(""); }}
            disabled={isPending}
          >
            Change number
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={handleSendOtp}
            disabled={isPending}
          >
            Resend code
          </Button>
        </div>
        {isPending && (
          <div className="flex justify-center">
            <IconLoader2 className="size-5 animate-spin text-muted-foreground" />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <Input
          type="tel"
          value={phone}
          onChange={(e) => setPhone(e.target.value)}
          placeholder="+1 (555) 000-0000"
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSendOtp();
          }}
        />
        <Button onClick={handleSendOtp} disabled={isPending || phone.length < 10}>
          {isPending ? (
            <IconLoader2 className="size-4 animate-spin" />
          ) : (
            <IconArrowRight className="size-4" />
          )}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">
        We&apos;ll send a verification code via SMS.
      </p>
    </div>
  );
}
