"use client";

import { useState, useRef, useEffect, useTransition } from "react";
import { errorFallback } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Card, CardContent, CardDescription, CardHeader, CardTitle,
} from "@/components/ui/card";
import {
  IconPhone, IconCircleCheck, IconLoader2, IconChevronDown, IconBrandWhatsapp,
} from "@tabler/icons-react";
import { toast } from "sonner";
import {
  changePhoneAction,
  verifyPhoneChangeAction,
  changeWhatsappPreferenceAction,
} from "@/actions/onboarding.actions";
import {
  COUNTRY_CODES,
  findCountryByCode,
  DEFAULT_COUNTRY_CODE,
  type CountryCode,
} from "@/components/onboarding/country-codes";

interface CommunicationSettingsFormProps {
  readonly phone: string | null;
  readonly phoneVerified: boolean;
  readonly whatsappConsent: boolean;
  readonly detectedCountry?: string;
}

export function CommunicationSettingsForm({
  phone: initialPhone,
  phoneVerified: initialVerified,
  whatsappConsent: initialWhatsapp,
  detectedCountry,
}: CommunicationSettingsFormProps) {
  return (
    <div className="grid gap-6">
      <PhoneSettingsCard
        initialPhone={initialPhone}
        initialVerified={initialVerified}
        detectedCountry={detectedCountry}
      />
      <WhatsappSettingsCard initialConsent={initialWhatsapp} />
    </div>
  );
}

// ─── Phone Card ─────────────────────────────────────────────────────────────

function PhoneSettingsCard({
  initialPhone,
  initialVerified,
  detectedCountry,
}: {
  readonly initialPhone: string | null;
  readonly initialVerified: boolean;
  readonly detectedCountry?: string;
}) {
  const defaultCountry = findCountryByCode(detectedCountry ?? DEFAULT_COUNTRY_CODE) ??
    /* v8 ignore next */
    findCountryByCode(DEFAULT_COUNTRY_CODE) ?? { code: DEFAULT_COUNTRY_CODE, name: "United States", dial: "+1", flag: "🇺🇸" } as CountryCode;

  const [isEditing, setIsEditing] = useState(false);
  const [selectedCountry, setSelectedCountry] = useState<CountryCode>(defaultCountry);
  const [number, setNumber] = useState("");
  const [showDropdown, setShowDropdown] = useState(false);
  const [search, setSearch] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [otp, setOtp] = useState("");
  const [verified, setVerified] = useState(initialVerified);
  const [currentPhone, setCurrentPhone] = useState(initialPhone);
  const [isPending, startTransition] = useTransition();
  const otpInputRef = useRef<HTMLInputElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const fullPhone = `${selectedCountry.dial}${number.replace(/\D/g, "")}`;

  useEffect(() => {
    if (otpSent && otpInputRef.current) otpInputRef.current.focus();
  }, [otpSent]);

  useEffect(() => {
    if (showDropdown && searchInputRef.current) searchInputRef.current.focus();
  }, [showDropdown]);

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

  const filteredCountries = COUNTRY_CODES.filter((c) => {
    if (!search.trim()) return true;
    const q = search.toLowerCase();
    return c.name.toLowerCase().includes(q) || c.code.toLowerCase().includes(q) || c.dial.includes(q);
  });

  function handleSendOtp() {
    if (number.replace(/\D/g, "").length < 6) {
      toast.error("Please enter a valid phone number.");
      return;
    }
    startTransition(async () => {
      const result = await changePhoneAction({ phone: fullPhone });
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
      const result = await verifyPhoneChangeAction({ phone: fullPhone, otp: code });
      if (result.success) {
        setVerified(true);
        setCurrentPhone(fullPhone);
        setIsEditing(false);
        setOtpSent(false);
        setOtp("");
        setNumber("");
        toast.success("Phone number updated and verified!");
      } else {
        toast.error(errorFallback(result.error, "Invalid code."));
        setOtp("");
      }
    });
  }

  function handleCancel() {
    setIsEditing(false);
    setOtpSent(false);
    setOtp("");
    setNumber("");
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconPhone className="size-5" />
          Phone Number
        </CardTitle>
        <CardDescription>
          Your phone number for account verification and security.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {!isEditing ? (
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              {currentPhone ? (
                <>
                  <span className="text-sm font-medium">{currentPhone}</span>
                  {verified && (
                    <span className="flex items-center gap-1 text-xs text-green-600">
                      <IconCircleCheck className="size-3.5" /> Verified
                    </span>
                  )}
                </>
              ) : (
                <span className="text-sm text-muted-foreground">No phone number set</span>
              )}
            </div>
            <Button variant="outline" size="sm" onClick={() => setIsEditing(true)}>
              {currentPhone ? "Change" : "Add phone"}
            </Button>
          </div>
        ) : otpSent ? (
          <div className="space-y-3">
            <p className="text-sm text-muted-foreground">
              Enter the 6-digit code sent to{" "}
              <span className="font-medium text-foreground">{selectedCountry.flag} {fullPhone}</span>
            </p>
            <Input
              ref={otpInputRef}
              type="text"
              inputMode="numeric"
              maxLength={6}
              value={otp}
              onChange={(e) => {
                const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                setOtp(digits);
                if (digits.length === 6) handleVerifyOtp(digits);
              }}
              placeholder="Enter 6-digit code"
              className="text-center text-xl tracking-[0.4em]"
              disabled={isPending}
            />
            <div className="flex justify-between">
              <Button variant="ghost" size="sm" onClick={handleCancel} disabled={isPending}>
                Cancel
              </Button>
              <Button variant="ghost" size="sm" onClick={handleSendOtp} disabled={isPending}>
                Resend code
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Label>New phone number</Label>
            <div className="flex gap-2">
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
                          onClick={() => {
                            setSelectedCountry(country);
                            setShowDropdown(false);
                            setSearch("");
                          }}
                        >
                          <span className="text-base leading-none">{country.flag}</span>
                          <span className="flex-1 truncate">{country.name}</span>
                          <span className="text-xs text-muted-foreground">{country.dial}</span>
                        </button>
                      ))}
                      {filteredCountries.length === 0 && (
                        <p className="px-2 py-3 text-center text-xs text-muted-foreground">No countries found</p>
                      )}
                    </div>
                  </div>
                )}
              </div>
              <Input
                type="tel"
                value={number}
                onChange={(e) => setNumber(e.target.value)}
                placeholder="Phone number"
                className="flex-1"
                onKeyDown={(e) => { if (e.key === "Enter") handleSendOtp(); }}
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" size="sm" onClick={handleCancel}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={handleSendOtp}
                disabled={isPending || number.replace(/\D/g, "").length < 6}
              >
                {isPending ? <IconLoader2 className="mr-2 size-4 animate-spin" /> : null}
                Send verification code
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}

// ─── WhatsApp Card ──────────────────────────────────────────────────────────

function WhatsappSettingsCard({ initialConsent }: { readonly initialConsent: boolean }) {
  const [consent, setConsent] = useState(initialConsent);
  const [isPending, startTransition] = useTransition();

  function handleToggle(checked: boolean) {
    setConsent(checked);
    startTransition(async () => {
      const result = await changeWhatsappPreferenceAction({ consent: checked });
      if (result.success) {
        toast.success(checked ? "WhatsApp notifications enabled." : "WhatsApp notifications disabled.");
      } else {
        setConsent(!checked);
        toast.error(result.error ?? "Failed to update preference.");
      }
    });
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="flex items-center gap-2">
          <IconBrandWhatsapp className="size-5" />
          WhatsApp Communication
        </CardTitle>
        <CardDescription>
          Choose whether to receive notifications and updates via WhatsApp.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <Label htmlFor="whatsapp-toggle" className="text-sm font-medium">
              WhatsApp notifications
            </Label>
            <p className="text-xs text-muted-foreground">
              {consent
                ? "You will receive updates via WhatsApp."
                : "WhatsApp notifications are turned off."}
            </p>
          </div>
          <Switch
            id="whatsapp-toggle"
            checked={consent}
            onCheckedChange={handleToggle}
            disabled={isPending}
          />
        </div>
      </CardContent>
    </Card>
  );
}
