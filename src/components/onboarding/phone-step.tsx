"use client";

import { useState, useRef, useEffect, useTransition, useMemo } from "react";
import { errorFallback } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { IconLoader2, IconArrowRight, IconCircleCheck, IconChevronDown } from "@tabler/icons-react";
import { toast } from "sonner";
import { sendPhoneOtpAction, verifyPhoneOtpAction } from "@/actions/onboarding.actions";
import {
  COUNTRY_CODES,
  findCountryByCode,
  DEFAULT_COUNTRY_CODE,
  type CountryCode,
} from "@/components/onboarding/country-codes";

interface PhoneStepProps {
  readonly onAdvance: () => void;
  /** ISO country code from ipinfo (e.g. "IN", "US") */
  readonly detectedCountry?: string;
}

export function PhoneStep({ onAdvance, detectedCountry }: PhoneStepProps) {
  /* v8 ignore next 2 -- DEFAULT_COUNTRY_CODE always found in COUNTRY_CODES */
  const initialCountry = findCountryByCode(detectedCountry ?? DEFAULT_COUNTRY_CODE) ??
    findCountryByCode(DEFAULT_COUNTRY_CODE) ?? { code: DEFAULT_COUNTRY_CODE, name: "United States", dial: "+1", flag: "🇺🇸" };

  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(initialCountry);
  const [number, setNumber] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [search, setSearch] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [verified, setVerified] = useState(false);
  const [isPending, startTransition] = useTransition();
  const otpInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fullPhone = `${selectedCountry.dial}${number.replace(/\D/g, "")}`;

  // Update selected country if detected country changes (geo loads async)
  useEffect(() => {
    if (detectedCountry) {
      const found = findCountryByCode(detectedCountry);
      // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: sync geo-detected country
      if (found) setSelectedCountry(found);
    }
  }, [detectedCountry]);

  useEffect(() => {
    if (otpSent && otpInputRef.current) {
      otpInputRef.current.focus();
    }
  }, [otpSent]);

  // Focus search when dropdown opens
  useEffect(() => {
    if (showDropdown && searchInputRef.current) {
      searchInputRef.current.focus();
    }
  }, [showDropdown]);

  // Close dropdown on outside click
  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target as Node)) {
        setShowDropdown(false);
        setSearch("");
      }
    }
    if (showDropdown) {
      document.addEventListener("mousedown", handleClickOutside);
      return () => document.removeEventListener("mousedown", handleClickOutside);
    }
  }, [showDropdown]);

  const filteredCountries = useMemo(() => {
    if (!search.trim()) return COUNTRY_CODES;
    const q = search.toLowerCase();
    return COUNTRY_CODES.filter(
      (c) =>
        c.name.toLowerCase().includes(q) ||
        c.code.toLowerCase().includes(q) ||
        c.dial.includes(q),
    );
  }, [search]);

  function handleSendOtp() {
    if (number.replace(/\D/g, "").length < 6) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    startTransition(async () => {
      const result = await sendPhoneOtpAction({ phone: fullPhone });
      /* c8 ignore next 4 -- V8 can't attribute through useTransition */
      if (result.success) {
        setOtpSent(true);
        toast.success("Verification code sent!");
      } else {
        toast.error(errorFallback(result.error, "Failed to send OTP."));
      }
    });
  }

  function handleVerifyOtp(code: string) {
    /* v8 ignore next */
    if (code.length !== 6) return;
    startTransition(async () => {
      const result = await verifyPhoneOtpAction({ phone: fullPhone, otp: code });
      if (result.success) {
        setVerified(true);
        toast.success("Phone verified!");
        setTimeout(onAdvance, 500);
      } else {
        toast.error(errorFallback(result.error, "Invalid code."));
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

  function selectCountry(country: CountryCode) {
    setSelectedCountry(country);
    setShowDropdown(false);
    setSearch("");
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
          We sent a 6-digit code to{" "}
          <span className="font-medium text-foreground">
            {selectedCountry.flag} {fullPhone}
          </span>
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
        {/* Country code selector */}
        <div className="relative" ref={dropdownRef}>
          <Button
            type="button"
            variant="outline"
            className="flex h-9 w-[110px] items-center justify-between gap-1 px-2.5"
            onClick={() => setShowDropdown(!showDropdown)}
          >
            <span className="text-base leading-none">{selectedCountry.flag}</span>
            <span className="text-sm font-medium">{selectedCountry.dial}</span>
            <IconChevronDown className="size-3.5 shrink-0 text-muted-foreground" />
          </Button>

          {showDropdown && (
            <div className="absolute left-0 top-full z-50 mt-1 w-64 rounded-lg border bg-popover shadow-lg">
              <div className="border-b p-2">
                <Input
                  ref={searchInputRef}
                  type="text"
                  placeholder="Search country..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="h-8 text-sm"
                />
              </div>
              <div className="max-h-52 overflow-y-auto p-1">
                {filteredCountries.map((country) => (
                  <button
                    key={country.code}
                    type="button"
                    className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left text-sm hover:bg-accent"
                    onClick={() => selectCountry(country)}
                  >
                    <span className="text-base leading-none">{country.flag}</span>
                    <span className="flex-1 truncate">{country.name}</span>
                    <span className="text-xs text-muted-foreground">{country.dial}</span>
                  </button>
                ))}
                {filteredCountries.length === 0 && (
                  <p className="px-2 py-3 text-center text-xs text-muted-foreground">
                    No countries found
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Phone number input */}
        <Input
          type="tel"
          value={number}
          onChange={(e) => setNumber(e.target.value)}
          placeholder="Phone number"
          className="flex-1"
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSendOtp();
          }}
        />

        <Button
          onClick={handleSendOtp}
          disabled={isPending || number.replace(/\D/g, "").length < 6}
        >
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
