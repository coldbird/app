"use client";

import { useState, useActionState } from "react";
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
import { SubmitButton, FormErrorBanner, FieldError, TagMultiSelect, type TagOption } from "@/components/shared";
import { createWarmupStrategyAction } from "@/actions/warmup-strategy.actions";
import type { ActionResult, CustomerOption } from "@/types";

interface CreateWarmupStrategyFormProps {
  readonly customers: CustomerOption[];
  readonly tagOptions: readonly TagOption[];
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function CreateWarmupStrategyForm({ customers, tagOptions, onSuccess }: CreateWarmupStrategyFormProps) {
  const [tagIds, setTagIds] = useState<string[]>([]);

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

      <p className="text-sm font-medium">Warmup Settings</p>

      <div className="grid grid-cols-2 gap-4">
        <div className="grid gap-2">
          <Label htmlFor="ws-dailyWarmupLimit">Daily Warmup Limit</Label>
          <Input id="ws-dailyWarmupLimit" name="dailyWarmupLimit" type="number" defaultValue={20} min={1} max={200} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="ws-incrementPerDay">Increase Per Day</Label>
          <Input id="ws-incrementPerDay" name="incrementPerDay" type="number" defaultValue={0} min={0} max={10} />
          <p className="text-xs text-muted-foreground">0 = disabled</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="ws-disableSlowRamp" name="disableSlowRamp" value="true" defaultChecked />
        <Label htmlFor="ws-disableSlowRamp" className="text-sm font-normal">
          Disable slow warmup
        </Label>
        <input type="hidden" name="disableSlowRamp" value="false" />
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
            <Label className="text-sm font-normal">Reply Rate</Label>
            <span className="text-xs text-muted-foreground">87%</span>
          </div>
          <Input name="replyRate" type="hidden" defaultValue={87} />
          <Slider defaultValue={[87]} min={1} max={100} step={1} />
        </div>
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

      <Separator />

      <div className="grid gap-2">
        <Label>Warmup Tags</Label>
        <TagMultiSelect
          options={tagOptions}
          value={tagIds}
          onChange={setTagIds}
          placeholder="Select warmup tags…"
        />
        <input type="hidden" name="tagIds" value={JSON.stringify(tagIds)} />
        <p className="text-xs text-muted-foreground">Tags are managed in Dashboard → Tags</p>
      </div>

      <SubmitButton isPending={false}>Create Strategy</SubmitButton>
    </form>
  );
}
