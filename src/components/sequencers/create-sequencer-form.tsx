"use client";

import { useState, useMemo, useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SubmitButton, FormErrorBanner, FieldError } from "@/components/shared";
import { SEQUENCER_TYPE_OPTIONS, SEQUENCER_TYPE_CONFIG } from "@/lib/ui-constants";
import { createSequencerAction } from "@/actions/sequencer.actions";
import type { ActionResult, CustomerOption, DomainOption } from "@/types";

interface CreateSequencerFormProps {
  readonly customers: CustomerOption[];
  readonly domains: DomainOption[];
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function CreateSequencerForm({ customers, domains, onSuccess }: CreateSequencerFormProps) {
  const [selectedCustomerId, setSelectedCustomerId] = useState<string | null>(null);

  const filteredDomains = useMemo(() => {
    if (!selectedCustomerId) return domains;
    return domains.filter((d) => d.customerId === selectedCustomerId);
  }, [domains, selectedCustomerId]);

  const [state, formAction] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await createSequencerAction(_prev, formData);
    if (result.success) onSuccess();
    return result;
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormErrorBanner state={state} />

      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" placeholder="e.g. Main Instantly Account" required />
        <FieldError errors={state.fieldErrors ? state.fieldErrors.name : undefined} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="type">Provider</Label>
        <Select name="type" required>
          <SelectTrigger>
            <SelectValue placeholder="Select provider" />
          </SelectTrigger>
          <SelectContent>
            {SEQUENCER_TYPE_OPTIONS.map((type) => (
              <SelectItem key={type} value={type}>
                <span className="flex items-center gap-2">
                  <span>{SEQUENCER_TYPE_CONFIG[type] ? SEQUENCER_TYPE_CONFIG[type].icon : undefined}</span>
                  {SEQUENCER_TYPE_CONFIG[type] ? SEQUENCER_TYPE_CONFIG[type].label : undefined}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError errors={state.fieldErrors ? state.fieldErrors.type : undefined} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="apiKey">API Key</Label>
        <Input id="apiKey" name="apiKey" type="password" placeholder="Enter API key" required />
        <FieldError errors={state.fieldErrors ? state.fieldErrors.apiKey : undefined} />
      </div>

      <div className="flex items-center gap-3">
        <Switch id="isGlobal" name="isGlobal" value="true" />
        <Label htmlFor="isGlobal" className="text-sm font-normal">
          Global — auto-connect all mailboxes
        </Label>
        <input type="hidden" name="isGlobal" value="false" />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="customerId">Customer (optional if global)</Label>
        <Select name="customerId" onValueChange={(val) => setSelectedCustomerId(val)}>
          <SelectTrigger>
            <SelectValue placeholder="Select customer" />
          </SelectTrigger>
          <SelectContent>
            {customers.map((c) => (
              <SelectItem key={c.id} value={c.id}>
                {c.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError errors={state.fieldErrors ? state.fieldErrors.customerId : undefined} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="defaultDomain">Default Domain (optional)</Label>
        <Select name="defaultDomain">
          <SelectTrigger>
            <SelectValue placeholder="Select domain" />
          </SelectTrigger>
          <SelectContent>
            {filteredDomains.map((d) => (
              <SelectItem key={d.id} value={d.name}>
                {d.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      <SubmitButton isPending={false}>Add Sequencer</SubmitButton>
    </form>
  );
}
