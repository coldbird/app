"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { SubmitButton, FormErrorBanner, FieldError } from "@/components/shared";
import {
  DOMAIN_PROVIDER_TYPE_OPTIONS,
  DOMAIN_PROVIDER_TYPE_CONFIG,
} from "@/lib/ui-constants";
import { createDomainProviderAction } from "@/actions/domain-provider.actions";
import type { ActionResult } from "@/types";

interface CreateDomainProviderFormProps {
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function CreateDomainProviderForm({ onSuccess }: CreateDomainProviderFormProps) {
  const [state, formAction] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await createDomainProviderAction(_prev, formData);
    if (result.success) onSuccess();
    return result;
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-4">
      <FormErrorBanner state={state} />

      <div className="grid gap-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" placeholder="e.g. My GoDaddy Account" required />
        <FieldError errors={state.fieldErrors?.name} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="type">Provider</Label>
        <Select name="type" required>
          <SelectTrigger>
            <SelectValue placeholder="Select provider" />
          </SelectTrigger>
          <SelectContent>
            {DOMAIN_PROVIDER_TYPE_OPTIONS.map((type) => (
              <SelectItem key={type} value={type}>
                <span className="flex items-center gap-2">
                  {/* v8 ignore next 2 -- type always matches config */}
                  <span>{DOMAIN_PROVIDER_TYPE_CONFIG[type]?.icon}</span>
                  {DOMAIN_PROVIDER_TYPE_CONFIG[type]?.label}
                </span>
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <FieldError errors={state.fieldErrors?.type} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="apiKey">API Key</Label>
        <Input id="apiKey" name="apiKey" type="password" placeholder="Enter API key" required />
        <FieldError errors={state.fieldErrors?.apiKey} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="apiSecret">API Secret</Label>
        <Input id="apiSecret" name="apiSecret" type="password" placeholder="Enter API secret" required />
        <FieldError errors={state.fieldErrors?.apiSecret} />
      </div>

      <SubmitButton isPending={false}>Add Provider</SubmitButton>
    </form>
  );
}
