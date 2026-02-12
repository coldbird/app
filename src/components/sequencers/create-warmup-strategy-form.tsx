"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Slider } from "@/components/ui/slider";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SubmitButton, FormErrorBanner, FieldError } from "@/components/shared";
import { createWarmupStrategyAction } from "@/actions/warmup-strategy.actions";
import type { ActionResult, CustomerOption } from "@/types";

interface CreateWarmupStrategyFormProps {
  readonly customers: CustomerOption[];
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function CreateWarmupStrategyForm({ customers, onSuccess }: CreateWarmupStrategyFormProps) {
  const [state, formAction] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await createWarmupStrategyAction(_prev, formData);
    if (result.success) onSuccess();
    return result;
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <FormErrorBanner state={state} />

      <div className="grid gap-2">
        <Label htmlFor="ws-name">Strategy Name</Label>
        <Input id="ws-name" name="name" placeholder="e.g. Standard 28-Day Warmup" required />
        <FieldError errors={state.fieldErrors?.name} />
      </div>

      <div className="flex items-center gap-3">
        <Switch id="ws-isDefault" name="isDefault" value="true" />
        <Label htmlFor="ws-isDefault" className="text-sm font-normal">
          Set as default strategy
        </Label>
        <input type="hidden" name="isDefault" value="false" />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="ws-customerId">Scope</Label>
        <Select name="customerId">
          <SelectTrigger>
            <SelectValue placeholder="Global (all customers)" />
          </SelectTrigger>
          <SelectContent>
            {customers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <Separator />

      <p className="text-sm font-medium">Initial Phase</p>

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="ws-initialDays">Duration (days)</Label>
          <Input id="ws-initialDays" name="initialDays" type="number" defaultValue={28} min={1} max={90} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ws-initialDailyLimit">Daily Limit</Label>
          <Input id="ws-initialDailyLimit" name="initialDailyLimit" type="number" defaultValue={20} min={1} max={200} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="ws-initialIncrease" name="initialIncreasePerDay" value="true" />
        <Label htmlFor="ws-initialIncrease" className="text-sm font-normal">
          Increase per day
        </Label>
        <input type="hidden" name="initialIncreasePerDay" value="false" />
      </div>

      <Separator />

      <p className="text-sm font-medium">Post-Initial Phase</p>

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="ws-postDailyLimit">Daily Limit</Label>
          <Input id="ws-postDailyLimit" name="postInitialDailyLimit" type="number" defaultValue={30} min={1} max={500} />
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="ws-postIncrease" name="postInitialIncreasePerDay" value="true" defaultChecked />
        <Label htmlFor="ws-postIncrease" className="text-sm font-normal">
          Increase per day
        </Label>
        <input type="hidden" name="postInitialIncreasePerDay" value="false" />
      </div>

      <Separator />

      <p className="text-sm font-medium">Advanced Settings</p>

      <div className="grid gap-4">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-normal">Weekdays Only</Label>
          <Switch name="weekdaysOnly" value="true" />
          <input type="hidden" name="weekdaysOnly" value="false" />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-normal">Read Emulation</Label>
          <Switch name="readEmulation" value="true" defaultChecked />
          <input type="hidden" name="readEmulation" value="false" />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-normal">Warm Custom Tracking Domain</Label>
          <Switch name="warmCustomTrackingDomain" value="true" defaultChecked />
          <input type="hidden" name="warmCustomTrackingDomain" value="false" />
        </div>
      </div>

      <div className="grid gap-4">
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Open Rate</Label>
            <span className="text-xs text-muted-foreground">87%</span>
          </div>
          <Input name="openRate" type="hidden" defaultValue={87} />
          <Slider defaultValue={[87]} min={1} max={100} step={1} />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Spam Protection</Label>
            <span className="text-xs text-muted-foreground">100%</span>
          </div>
          <Input name="spamProtection" type="hidden" defaultValue={100} />
          <Slider defaultValue={[100]} min={1} max={100} step={1} />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Mark Important</Label>
            <span className="text-xs text-muted-foreground">36%</span>
          </div>
          <Input name="markImportant" type="hidden" defaultValue={36} />
          <Slider defaultValue={[36]} min={1} max={100} step={1} />
        </div>
      </div>

      <SubmitButton isPending={false}>Create Strategy</SubmitButton>
    </form>
  );
}
