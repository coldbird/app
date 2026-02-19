"use client";

import { useState, useActionState, useCallback } from "react";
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
import { updateWarmupStrategyAction } from "@/actions/warmup-strategy.actions";
import type { ActionResult, CustomerOption, WarmupStrategyRow } from "@/types";

interface EditWarmupStrategyFormProps {
  readonly strategy: WarmupStrategyRow;
  readonly customers: CustomerOption[];
  readonly tagOptions: readonly TagOption[];
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function EditWarmupStrategyForm({ strategy, customers, tagOptions, onSuccess }: EditWarmupStrategyFormProps) {
  // Controlled slider + hidden input sync
  const [replyRate, setReplyRate] = useState(strategy.replyRate);
  const [openRate, setOpenRate] = useState(strategy.openRate);
  const [spamProtection, setSpamProtection] = useState(strategy.spamProtection);
  const [markImportant, setMarkImportant] = useState(strategy.markImportant);
  const [tagIds, setTagIds] = useState<string[]>(strategy.tags.map((t) => t.id));

  const [state, formAction] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await updateWarmupStrategyAction(_prev, formData);
    if (result.success) onSuccess();
    return result;
  }, initialState);

  const handleSlider = useCallback(
    (setter: (v: number) => void) => (values: number[]) => setter(values[0]),
    [],
  );

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <FormErrorBanner state={state} />
      <input type="hidden" name="id" value={strategy.id} />

      <div className="grid gap-2">
        <Label htmlFor="es-name">Strategy Name</Label>
        <Input id="es-name" name="name" defaultValue={strategy.name} required />
        <FieldError errors={state.fieldErrors?.name} />
      </div>

      <div className="flex items-center gap-3">
        <Switch id="es-isDefault" name="isDefault" value="true" defaultChecked={strategy.isDefault} />
        <Label htmlFor="es-isDefault" className="text-sm font-normal">
          Set as default strategy
        </Label>
        <input type="hidden" name="isDefault" value="false" />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="es-customerId">Scope</Label>
        <Select name="customerId" defaultValue={strategy.customerId ?? undefined}>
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
          <Label htmlFor="es-dailyWarmupLimit">Daily Warmup Limit</Label>
          <Input id="es-dailyWarmupLimit" name="dailyWarmupLimit" type="number" defaultValue={strategy.dailyWarmupLimit} min={1} max={200} />
        </div>
        <div className="grid gap-2">
          <Label htmlFor="es-incrementPerDay">Increase Per Day</Label>
          <Input id="es-incrementPerDay" name="incrementPerDay" type="number" defaultValue={strategy.incrementPerDay} min={0} max={10} />
          <p className="text-xs text-muted-foreground">0 = disabled</p>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Switch id="es-disableSlowRamp" name="disableSlowRamp" value="true" defaultChecked={strategy.disableSlowRamp} />
        <Label htmlFor="es-disableSlowRamp" className="text-sm font-normal">
          Disable slow warmup
        </Label>
        <input type="hidden" name="disableSlowRamp" value="false" />
      </div>

      <Separator />

      <p className="text-sm font-medium">Advanced Settings</p>

      <div className="grid gap-4">
        <div className="flex items-center justify-between">
          <Label className="text-sm font-normal">Weekdays Only</Label>
          <Switch name="weekdaysOnly" value="true" defaultChecked={strategy.weekdaysOnly} />
          <input type="hidden" name="weekdaysOnly" value="false" />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-normal">Read Emulation</Label>
          <Switch name="readEmulation" value="true" defaultChecked={strategy.readEmulation} />
          <input type="hidden" name="readEmulation" value="false" />
        </div>
        <div className="flex items-center justify-between">
          <Label className="text-sm font-normal">Warm Custom Tracking Domain</Label>
          <Switch name="warmCustomTrackingDomain" value="true" defaultChecked={strategy.warmCustomTrackingDomain} />
          <input type="hidden" name="warmCustomTrackingDomain" value="false" />
        </div>
      </div>

      <div className="grid gap-4">
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Reply Rate</Label>
            <span className="text-xs text-muted-foreground">{replyRate}%</span>
          </div>
          <input name="replyRate" type="hidden" value={replyRate} />
          <Slider value={[replyRate]} onValueChange={handleSlider(setReplyRate)} min={1} max={100} step={1} />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Open Rate</Label>
            <span className="text-xs text-muted-foreground">{openRate}%</span>
          </div>
          <input name="openRate" type="hidden" value={openRate} />
          <Slider value={[openRate]} onValueChange={handleSlider(setOpenRate)} min={1} max={100} step={1} />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Spam Protection</Label>
            <span className="text-xs text-muted-foreground">{spamProtection}%</span>
          </div>
          <input name="spamProtection" type="hidden" value={spamProtection} />
          <Slider value={[spamProtection]} onValueChange={handleSlider(setSpamProtection)} min={1} max={100} step={1} />
        </div>
        <div className="grid gap-2">
          <div className="flex items-center justify-between">
            <Label className="text-sm font-normal">Mark Important</Label>
            <span className="text-xs text-muted-foreground">{markImportant}%</span>
          </div>
          <input name="markImportant" type="hidden" value={markImportant} />
          <Slider value={[markImportant]} onValueChange={handleSlider(setMarkImportant)} min={1} max={100} step={1} />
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

      <SubmitButton isPending={false}>Save Changes</SubmitButton>
    </form>
  );
}
