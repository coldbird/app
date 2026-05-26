"use client";

import { useActionState, useCallback, useRef, useState } from "react";
import {
  IconBuilding,
  IconMapPin,
  IconReceipt,
  IconCalendar,
  IconCurrencyDollar,
  IconUsers,
  IconTestPipe,
  IconChartBar,
  IconCoin,
  IconLoader2,
} from "@tabler/icons-react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SettingsCard, FormErrorBanner, FieldError } from "@/components/shared";
import { upsertBillingProfileAction } from "@/actions/billing.actions";
import { BILLING_DEFAULTS, VA_MONTHLY_MULTIPLIER, CURRENCY_SYMBOL } from "@/lib/billing-constants";
import { VA_RATE_TYPES, CURRENCIES, type BillingProfileData, type CurrencyCode, type MailboxCounts, type SerializedBillingProfile, type VaRateType } from "@/types/billing.types";
import type { ActionResult } from "@/types";

// ── Discount badge ─────────────────────────────────────────────────────────────

function DiscountBadge({ listed, billed }: { listed: number; billed: number }) {
  if (listed <= 0 || billed >= listed) return null;
  const pct = Math.round(((listed - billed) / listed) * 100);
  return (
    <Badge variant="secondary" className="text-xs text-emerald-700 bg-emerald-50 border-emerald-200 border">
      {pct}% off
    </Badge>
  );
}

// ── Bill preview ───────────────────────────────────────────────────────────────

interface BillValues {
  gsuiteListedPrice: number;
  gsuiteBilledPrice: number;
  outlookListedPrice: number;
  outlookBilledPrice: number;
  smtpListedPrice: number;
  smtpBilledPrice: number;
  coldinfraListedPrice: number;
  coldinfraBilledPrice: number;
  vaEnabled: boolean;
  vaCount: number;
  vaRateType: VaRateType;
  vaRate: number;
  placementTestingEnabled: boolean;
  placementTestingRatePerMailbox: number;
  applyGst: boolean;
  currency: CurrencyCode;
}

function computePreview(v: BillValues, counts: MailboxCounts) {
  const mailbox =
    counts.gsuite * v.gsuiteBilledPrice +
    counts.outlook * v.outlookBilledPrice +
    counts.smtp * v.smtpBilledPrice +
    counts.coldinfra * v.coldinfraBilledPrice;
  const multiplier = VA_MONTHLY_MULTIPLIER[v.vaRateType];
  const va = v.vaEnabled ? v.vaCount * v.vaRate * multiplier : 0;
  const placement = v.placementTestingEnabled
    ? counts.total * v.placementTestingRatePerMailbox
    : 0;
  const subtotal = mailbox + va + placement;
  const gst = v.applyGst ? subtotal * 0.18 : 0;
  return { mailbox, va, placement, subtotal, gst, total: subtotal + gst };
}

function fmt(n: number, currency: CurrencyCode = "USD") {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, minimumFractionDigits: 2 }).format(n);
}

function BillPreview({ values, counts }: { values: BillValues; counts: MailboxCounts }) {
  const p = computePreview(values, counts);
  const { currency } = values;
  return (
    <div className="space-y-2 text-sm">
      <div className="flex justify-between">
        <span className="text-muted-foreground">
          Mailboxes ({counts.gsuite}G + {counts.outlook}O + {counts.smtp}S + {counts.coldinfra}C)
        </span>
        <span className="font-mono">{fmt(p.mailbox, currency)}</span>
      </div>
      {values.vaEnabled && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            VA ({values.vaCount} × {fmt(values.vaRate, currency)}/{values.vaRateType.toLowerCase()})
          </span>
          <span className="font-mono">{fmt(p.va, currency)}</span>
        </div>
      )}
      {values.placementTestingEnabled && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">
            Placement testing ({counts.total} mailboxes)
          </span>
          <span className="font-mono">{fmt(p.placement, currency)}</span>
        </div>
      )}
      <div className="flex justify-between border-t pt-2">
        <span className="text-muted-foreground">Subtotal</span>
        <span className="font-mono">{fmt(p.subtotal, currency)}</span>
      </div>
      {values.applyGst && (
        <div className="flex justify-between">
          <span className="text-muted-foreground">GST (18%)</span>
          <span className="font-mono">{fmt(p.gst, currency)}</span>
        </div>
      )}
      <div className="flex justify-between border-t pt-2 font-semibold">
        <span>Estimated Total</span>
        <span className="font-mono">{fmt(p.total, currency)}</span>
      </div>
    </div>
  );
}

// ── Input row helper ───────────────────────────────────────────────────────────

function PriceRow({
  label,
  listedName,
  billedName,
  listedValue,
  billedValue,
  onListedChange,
  onBilledChange,
  currencySymbol,
  fieldErrors,
}: {
  label: string;
  listedName: string;
  billedName: string;
  listedValue: number;
  billedValue: number;
  onListedChange: (v: number) => void;
  onBilledChange: (v: number) => void;
  currencySymbol: string;
  fieldErrors?: Record<string, string[]>;
}) {
  const [rawListed, setRawListed] = useState(String(listedValue));
  const [rawBilled, setRawBilled] = useState(String(billedValue));
  return (
    <div className="space-y-2">
      <div className="text-sm font-medium">{label}</div>
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-1">
          <Label htmlFor={listedName} className="text-xs text-muted-foreground">
            Listed price ({currencySymbol}/mailbox/mo)
          </Label>
          <Input
            id={listedName}
            name={listedName}
            type="number"
            step="0.01"
            min="0"
            value={rawListed}
            onChange={(e) => setRawListed(e.target.value)}
            onBlur={() => {
              const v = parseFloat(rawListed);
              onListedChange(isNaN(v) ? 0 : v);
            }}
          />
          <FieldError errors={fieldErrors?.[listedName]} />
        </div>
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Label htmlFor={billedName} className="text-xs text-muted-foreground">
              Billed price ({currencySymbol}/mailbox/mo)
            </Label>
            <DiscountBadge listed={listedValue} billed={billedValue} />
          </div>
          <Input
            id={billedName}
            name={billedName}
            type="number"
            step="0.01"
            min="0"
            value={rawBilled}
            onChange={(e) => setRawBilled(e.target.value)}
            onBlur={() => {
              const v = parseFloat(rawBilled);
              onBilledChange(isNaN(v) ? 0 : v);
            }}
          />
          <FieldError errors={fieldErrors?.[billedName]} />
        </div>
      </div>
    </div>
  );
}

// ── Component ──────────────────────────────────────────────────────────────────

interface BillingProfileFormProps {
  readonly userId: string;
  readonly data: BillingProfileData;
}

function initValues(profile: SerializedBillingProfile | null): BillValues {
  return {
    gsuiteListedPrice: profile?.gsuiteListedPrice ?? BILLING_DEFAULTS.gsuiteListedPrice,
    gsuiteBilledPrice: profile?.gsuiteBilledPrice ?? BILLING_DEFAULTS.gsuiteBilledPrice,
    outlookListedPrice: profile?.outlookListedPrice ?? BILLING_DEFAULTS.outlookListedPrice,
    outlookBilledPrice: profile?.outlookBilledPrice ?? BILLING_DEFAULTS.outlookBilledPrice,
    smtpListedPrice: profile?.smtpListedPrice ?? BILLING_DEFAULTS.smtpListedPrice,
    smtpBilledPrice: profile?.smtpBilledPrice ?? BILLING_DEFAULTS.smtpBilledPrice,
    coldinfraListedPrice: profile?.coldinfraListedPrice ?? BILLING_DEFAULTS.coldinfraListedPrice,
    coldinfraBilledPrice: profile?.coldinfraBilledPrice ?? BILLING_DEFAULTS.coldinfraBilledPrice,
    vaEnabled: profile?.vaEnabled ?? false,
    vaCount: profile?.vaCount ?? BILLING_DEFAULTS.vaCount,
    vaRateType: (profile?.vaRateType ?? BILLING_DEFAULTS.vaRateType) as VaRateType,
    vaRate: profile?.vaRate ?? BILLING_DEFAULTS.vaRate,
    placementTestingEnabled: profile?.placementTestingEnabled ?? false,
    placementTestingRatePerMailbox:
      profile?.placementTestingRatePerMailbox ??
      BILLING_DEFAULTS.placementTestingRatePerMailbox,
    applyGst: profile?.applyGst ?? false,
    currency: (profile?.currency ?? BILLING_DEFAULTS.currency) as CurrencyCode,
  };
}

export function BillingProfileForm({ userId, data }: BillingProfileFormProps) {
  const profile = data.profile;
  const counts = data.counts;

  // Compute before hooks — used as useState initial values
  const defaultDate = profile?.billingStartDate
    ? new Date(profile.billingStartDate).toISOString().slice(0, 10)
    : new Date().toISOString().slice(0, 10);

  // Controlled text inputs — prevent values from clearing on save/error
  const [companyName, setCompanyName] = useState(profile?.companyName ?? "");
  const [addressLine1, setAddressLine1] = useState(profile?.addressLine1 ?? "");
  const [addressLine2, setAddressLine2] = useState(profile?.addressLine2 ?? "");
  const [city, setCity] = useState(profile?.city ?? "");
  const [stateField, setStateField] = useState(profile?.state ?? "");
  const [postalCode, setPostalCode] = useState(profile?.postalCode ?? "");
  const [country, setCountry] = useState(profile?.country ?? "");
  const [billingStartDate, setBillingStartDate] = useState(defaultDate);
  const [gstNumber, setGstNumber] = useState(profile?.gstNumber ?? "");
  const [gstStateCode, setGstStateCode] = useState(profile?.gstStateCode ?? "");
  const [applyGst, setApplyGst] = useState(profile?.applyGst ?? false);
  const [values, setValues] = useState<BillValues>(initValues(profile));

  // Raw string state for number inputs — lets user clear the field to retype
  const [rawVaCount, setRawVaCount] = useState(
    String(profile?.vaCount ?? BILLING_DEFAULTS.vaCount),
  );
  const [rawVaRate, setRawVaRate] = useState(
    String(profile?.vaRate ?? BILLING_DEFAULTS.vaRate),
  );
  const [rawPlacementRate, setRawPlacementRate] = useState(
    String(profile?.placementTestingRatePerMailbox ?? BILLING_DEFAULTS.placementTestingRatePerMailbox),
  );

  const currSymbol = CURRENCY_SYMBOL[values.currency] ?? values.currency;
  const isIndia = country.trim().toLowerCase() === "india";

  const initialState: ActionResult = { success: false, error: "" };
  const [state, formAction, isPending] = useActionState(upsertBillingProfileAction, initialState);

  // ── Auto-save ────────────────────────────────────────────────────────────────
  const formRef = useRef<HTMLFormElement>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [saveStatus, setSaveStatus] = useState<"idle" | "pending">("idle");

  const triggerAutoSave = useCallback(() => {
    if (saveTimerRef.current !== null) clearTimeout(saveTimerRef.current);
    setSaveStatus("pending");
    saveTimerRef.current = setTimeout(() => {
      setSaveStatus("idle");
      formRef.current?.requestSubmit();
    }, 300);
  }, []);

  const update = useCallback(
    (patch: Partial<BillValues>) => {
      setValues((prev) => ({ ...prev, ...patch }));
      triggerAutoSave();
    },
    [triggerAutoSave],
  );

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <input type="hidden" name="userId" value={userId} />

      {/* Save status indicator */}
      <div className="flex items-center justify-end gap-1.5 text-xs">
        {saveStatus === "pending" && !isPending && (
          <span className="text-muted-foreground">Unsaved changes…</span>
        )}
        {isPending && (
          <span className="flex items-center gap-1 text-muted-foreground">
            <IconLoader2 className="size-3 animate-spin" />
            Saving…
          </span>
        )}
      </div>

      <FormErrorBanner state={state} />

      {/* 1 — Company Info */}
      <SettingsCard
        icon={<IconBuilding className="size-4" />}
        title="Company Info"
        description="Legal company name shown on billing documents."
        collapsible={false}
      >
        <div className="space-y-1">
          <Label htmlFor="companyName">Company name</Label>
          <Input
            id="companyName"
            name="companyName"
            value={companyName}
            onChange={(e) => setCompanyName(e.target.value)}
            onBlur={triggerAutoSave}
            placeholder="Acme Corp"
          />
          <FieldError errors={state.fieldErrors?.["companyName"]} />
        </div>
      </SettingsCard>

      {/* 2 — Billing Address */}
      <SettingsCard
        icon={<IconMapPin className="size-4" />}
        title="Billing Address"
        description="Full billing address for invoicing purposes."
        collapsible={false}
      >
        <div className="space-y-4">
          <div className="space-y-1">
            <Label htmlFor="addressLine1">Address line 1</Label>
            <Input
              id="addressLine1"
              name="addressLine1"
              value={addressLine1}
              onChange={(e) => setAddressLine1(e.target.value)}
              onBlur={triggerAutoSave}
              placeholder="123 Main Street"
            />
            <FieldError errors={state.fieldErrors?.["addressLine1"]} />
          </div>
          <div className="space-y-1">
            <Label htmlFor="addressLine2">Address line 2 (optional)</Label>
            <Input
              id="addressLine2"
              name="addressLine2"
              value={addressLine2}
              onChange={(e) => setAddressLine2(e.target.value)}
              onBlur={triggerAutoSave}
              placeholder="Suite 100"
            />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="city">City</Label>
              <Input
                id="city"
                name="city"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                onBlur={triggerAutoSave}
                placeholder="Mumbai"
              />
              <FieldError errors={state.fieldErrors?.["city"]} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="state">State / Province (optional)</Label>
              <Input
                id="state"
                name="state"
                value={stateField}
                onChange={(e) => setStateField(e.target.value)}
                onBlur={triggerAutoSave}
                placeholder="Maharashtra"
              />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-1">
              <Label htmlFor="country">Country</Label>
              <Input
                id="country"
                name="country"
                value={country}
                onChange={(e) => setCountry(e.target.value)}
                onBlur={triggerAutoSave}
                placeholder="India"
              />
              <FieldError errors={state.fieldErrors?.["country"]} />
            </div>
            <div className="space-y-1">
              <Label htmlFor="postalCode">Postal code (optional)</Label>
              <Input
                id="postalCode"
                name="postalCode"
                value={postalCode}
                onChange={(e) => setPostalCode(e.target.value)}
                onBlur={triggerAutoSave}
                placeholder="400001"
              />
            </div>
          </div>
        </div>
      </SettingsCard>

      {/* 3 — Billing Cycle */}
      <SettingsCard
        icon={<IconCalendar className="size-4" />}
        title="Billing Cycle"
        description="The date billing starts for this customer. The day-of-month repeats every month."
        collapsible={false}
      >
        <div className="space-y-1">
          <Label htmlFor="billingStartDate">Billing start date</Label>
          <Input
            id="billingStartDate"
            name="billingStartDate"
            type="date"
            value={billingStartDate}
            onChange={(e) => setBillingStartDate(e.target.value)}
            onBlur={triggerAutoSave}
          />
          <p className="text-xs text-muted-foreground">
            The day of this date will repeat as the monthly billing day (e.g. if you pick the 15th, billing runs on the 15th of every month).
          </p>
          <FieldError errors={state.fieldErrors?.["billingStartDate"]} />
        </div>
      </SettingsCard>

      {/* 4 — Currency */}
      <SettingsCard
        icon={<IconCoin className="size-4" />}
        title="Currency"
        description="Billing currency for this customer. All prices are stored and invoiced in this currency."
        collapsible={false}
      >
        <div className="space-y-1">
          <Label htmlFor="currency">Currency</Label>
          <Select
            name="currency"
            value={values.currency}
            onValueChange={(v) => update({ currency: v as CurrencyCode })}
          >
            <SelectTrigger id="currency" className="w-40">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {CURRENCIES.map((c) => (
                <SelectItem key={c} value={c}>
                  {CURRENCY_SYMBOL[c]} {c}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </SettingsCard>

      {/* 5 — Tax */}
      <SettingsCard
        icon={<IconReceipt className="size-4" />}
        title="Tax"
        description="Apply Indian GST (18%) to this customer's invoice."
        collapsible={false}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <Label htmlFor="applyGst">Apply GST (18%)</Label>
              {isIndia && !applyGst && (
                <p className="text-xs text-amber-600 mt-0.5">
                  Customer country is India — GST is recommended.
                </p>
              )}
            </div>
            <Switch
              id="applyGst"
              checked={applyGst}
              onCheckedChange={(checked) => {
              setApplyGst(checked);
              update({ applyGst: checked });
            }}
            />
          </div>
          <input type="hidden" name="applyGst" value={applyGst ? "true" : ""} />
          {applyGst && (
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1">
                <Label htmlFor="gstNumber">GST number</Label>
                <Input
                  id="gstNumber"
                  name="gstNumber"
                  value={gstNumber}
                  onChange={(e) => setGstNumber(e.target.value)}
                  onBlur={triggerAutoSave}
                  placeholder="22AAAAA0000A1Z5"
                  className="font-mono uppercase"
                />
                <FieldError errors={state.fieldErrors?.["gstNumber"]} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="gstStateCode">State code</Label>
                <Input
                  id="gstStateCode"
                  name="gstStateCode"
                  value={gstStateCode}
                  onChange={(e) => setGstStateCode(e.target.value)}
                  onBlur={triggerAutoSave}
                  placeholder="27 (Maharashtra)"
                  className="font-mono"
                />
                <FieldError errors={state.fieldErrors?.["gstStateCode"]} />
              </div>
            </div>
          )}
        </div>
      </SettingsCard>

      {/* 6 — Provider Pricing */}
      <SettingsCard
        icon={<IconCurrencyDollar className="size-4" />}
        title="Provider Pricing"
        description="Set listed (rack) price and the actual billed price per mailbox per month for each provider. Discount is computed automatically."
        collapsible={false}
      >
        <div className="space-y-6">
          <PriceRow
            label="GSuite"
            listedName="gsuiteListedPrice"
            billedName="gsuiteBilledPrice"
            listedValue={values.gsuiteListedPrice}
            billedValue={values.gsuiteBilledPrice}
            onListedChange={(v) => update({ gsuiteListedPrice: v })}
            onBilledChange={(v) => update({ gsuiteBilledPrice: v })}
            currencySymbol={currSymbol}
            fieldErrors={state.fieldErrors}
          />
          <PriceRow
            label="Microsoft 365 (Outlook)"
            listedName="outlookListedPrice"
            billedName="outlookBilledPrice"
            listedValue={values.outlookListedPrice}
            billedValue={values.outlookBilledPrice}
            onListedChange={(v) => update({ outlookListedPrice: v })}
            onBilledChange={(v) => update({ outlookBilledPrice: v })}
            currencySymbol={currSymbol}
            fieldErrors={state.fieldErrors}
          />
          <PriceRow
            label="SMTP"
            listedName="smtpListedPrice"
            billedName="smtpBilledPrice"
            listedValue={values.smtpListedPrice}
            billedValue={values.smtpBilledPrice}
            onListedChange={(v) => update({ smtpListedPrice: v })}
            onBilledChange={(v) => update({ smtpBilledPrice: v })}
            currencySymbol={currSymbol}
            fieldErrors={state.fieldErrors}
          />
          <PriceRow
            label="coldInfra"
            listedName="coldinfraListedPrice"
            billedName="coldinfraBilledPrice"
            listedValue={values.coldinfraListedPrice}
            billedValue={values.coldinfraBilledPrice}
            onListedChange={(v) => update({ coldinfraListedPrice: v })}
            onBilledChange={(v) => update({ coldinfraBilledPrice: v })}
            currencySymbol={currSymbol}
            fieldErrors={state.fieldErrors}
          />
        </div>
      </SettingsCard>

      {/* 7 — Virtual Assistant */}
      <SettingsCard
        icon={<IconUsers className="size-4" />}
        title="Virtual Assistant"
        description="Configure VA pricing for this customer."
        collapsible={false}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="vaEnabled">Enable VA billing</Label>
            <Switch
              id="vaEnabled"
              checked={values.vaEnabled}
              onCheckedChange={(checked) => update({ vaEnabled: checked })}
            />
          </div>
          <input type="hidden" name="vaEnabled" value={values.vaEnabled ? "true" : ""} />
          {values.vaEnabled && (
            <div className="grid grid-cols-3 gap-4">
              <div className="space-y-1">
                <Label htmlFor="vaCount">Number of VAs</Label>
                <Input
                  id="vaCount"
                  name="vaCount"
                  type="number"
                  min="1"
                  value={rawVaCount}
                  onChange={(e) => setRawVaCount(e.target.value)}
                  onBlur={() => {
                    const v = parseInt(rawVaCount, 10);
                    update({ vaCount: isNaN(v) || v < 1 ? 1 : v });
                  }}
                />
                <FieldError errors={state.fieldErrors?.["vaCount"]} />
              </div>
              <div className="space-y-1">
                <Label htmlFor="vaRateType">Rate type</Label>
                <Select
                  name="vaRateType"
                  value={values.vaRateType}
                  onValueChange={(v) => update({ vaRateType: v as VaRateType })}
                >
                  <SelectTrigger id="vaRateType">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {VA_RATE_TYPES.map((t) => (
                      <SelectItem key={t} value={t}>
                        {t.charAt(0) + t.slice(1).toLowerCase()}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1">
                <Label htmlFor="vaRate">
                  Rate ({currSymbol} per VA/{values.vaRateType.toLowerCase()})
                </Label>
                <Input
                  id="vaRate"
                  name="vaRate"
                  type="number"
                  step="0.01"
                  min="0"
                  value={rawVaRate}
                  onChange={(e) => setRawVaRate(e.target.value)}
                  onBlur={() => {
                    const v = parseFloat(rawVaRate);
                    update({ vaRate: isNaN(v) ? 0 : v });
                  }}
                />
                <FieldError errors={state.fieldErrors?.["vaRate"]} />
              </div>
            </div>
          )}
          {values.vaEnabled && (
            <p className="text-xs text-muted-foreground">
              Monthly equivalent: {new Intl.NumberFormat("en-US", { style: "currency", currency: values.currency }).format(values.vaCount * values.vaRate * VA_MONTHLY_MULTIPLIER[values.vaRateType])} / month
            </p>
          )}
        </div>
      </SettingsCard>

      {/* 8 — Placement Testing */}
      <SettingsCard
        icon={<IconTestPipe className="size-4" />}
        title="Placement Testing"
        description="Charge per mailbox per month for placement / spam testing."
        collapsible={false}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <Label htmlFor="placementTestingEnabled">Enable placement testing billing</Label>
            <Switch
              id="placementTestingEnabled"
              checked={values.placementTestingEnabled}
              onCheckedChange={(checked) => update({ placementTestingEnabled: checked })}
            />
          </div>
          <input type="hidden" name="placementTestingEnabled" value={values.placementTestingEnabled ? "true" : ""} />
          {values.placementTestingEnabled && (
            <div className="space-y-1">
              <Label htmlFor="placementTestingRatePerMailbox">Rate ({currSymbol} per mailbox/mo)</Label>
              <Input
                id="placementTestingRatePerMailbox"
                name="placementTestingRatePerMailbox"
                type="number"
                step="0.01"
                min="0"
                value={rawPlacementRate}
                onChange={(e) => setRawPlacementRate(e.target.value)}
                onBlur={() => {
                  const v = parseFloat(rawPlacementRate);
                  update({ placementTestingRatePerMailbox: isNaN(v) ? 0 : v });
                }}
              />
              <FieldError errors={state.fieldErrors?.["placementTestingRatePerMailbox"]} />
            </div>
          )}
        </div>
      </SettingsCard>

      {/* 9 — Bill Preview */}
      <SettingsCard
        icon={<IconChartBar className="size-4" />}
        title="Estimated Monthly Bill"
        description={`Based on current active mailboxes: ${counts.gsuite} GSuite · ${counts.outlook} Outlook · ${counts.smtp} SMTP.`}
        collapsible={false}
      >
      <BillPreview values={values} counts={counts} />
      </SettingsCard>
    </form>
  );
}
