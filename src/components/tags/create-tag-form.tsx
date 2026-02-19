"use client";

import { useState, useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Checkbox } from "@/components/ui/checkbox";
import { SubmitButton, FormErrorBanner, FieldError } from "@/components/shared";
import { formatSequencerType } from "@/lib/ui-constants";
import { createTagAction } from "@/actions/tag.actions";
import type { ActionResult, SequencerOption } from "@/types";

interface CreateTagFormProps {
  readonly sequencers: SequencerOption[];
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function CreateTagForm({ sequencers, onSuccess }: CreateTagFormProps) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);

  const [state, formAction] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    formData.set("sequencerIds", JSON.stringify(selectedIds));
    const result = await createTagAction(_prev, formData);
    if (result.success) onSuccess();
    return result;
  }, initialState);

  const toggleSequencer = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((s) => s !== id) : [...prev, id],
    );
  };

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <FormErrorBanner state={state} />

      <div className="grid gap-2">
        <Label htmlFor="tag-label">Label</Label>
        <Input
          id="tag-label"
          name="label"
          placeholder="e.g. High Priority"
          required
          maxLength={100}
        />
        <FieldError errors={state.fieldErrors?.label} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="tag-description">Description</Label>
        <Textarea
          id="tag-description"
          name="description"
          placeholder="Optional description for this tag"
          rows={3}
        />
        <FieldError errors={state.fieldErrors?.description} />
      </div>

      <div className="grid gap-2">
        <Label>Providers</Label>
        <p className="text-xs text-muted-foreground">
          Select which providers to sync this tag to.
        </p>
        {sequencers.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            No active providers found.
          </p>
        ) : (
          <div className="space-y-2 mt-1">
            {sequencers.map((seq) => (
              <label
                key={seq.id}
                className="flex items-center gap-2 cursor-pointer"
              >
                <Checkbox
                  checked={selectedIds.includes(seq.id)}
                  onCheckedChange={() => toggleSequencer(seq.id)}
                />
                <span className="text-sm">
                  {seq.name}
                  <span className="text-muted-foreground ml-1">
                    ({formatSequencerType(seq.type)})
                  </span>
                </span>
              </label>
            ))}
          </div>
        )}
        <FieldError errors={state.fieldErrors?.sequencerIds} />
      </div>

      <SubmitButton isPending={false}>Create Tag</SubmitButton>
    </form>
  );
}
