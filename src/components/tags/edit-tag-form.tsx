"use client";

import { useActionState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { SubmitButton, FormErrorBanner, FieldError } from "@/components/shared";
import { formatSequencerType } from "@/lib/ui-constants";
import { updateTagAction } from "@/actions/tag.actions";
import type { ActionResult, TagRow } from "@/types";

interface EditTagFormProps {
  readonly tag: TagRow;
  readonly onSuccess: () => void;
}

const initialState: ActionResult = { success: false };

export function EditTagForm({ tag, onSuccess }: EditTagFormProps) {
  const [state, formAction] = useActionState(async (_prev: ActionResult, formData: FormData) => {
    const result = await updateTagAction(_prev, formData);
    if (result.success) onSuccess();
    return result;
  }, initialState);

  return (
    <form action={formAction} className="flex flex-col gap-5">
      <FormErrorBanner state={state} />
      <input type="hidden" name="id" value={tag.id} />

      <div className="grid gap-2">
        <Label htmlFor="edit-tag-label">Label</Label>
        <Input
          id="edit-tag-label"
          name="label"
          defaultValue={tag.label}
          maxLength={100}
        />
        <FieldError errors={state.fieldErrors?.label} />
      </div>

      <div className="grid gap-2">
        <Label htmlFor="edit-tag-description">Description</Label>
        <Textarea
          id="edit-tag-description"
          name="description"
          defaultValue={tag.description ?? ""}
          rows={3}
        />
        <FieldError errors={state.fieldErrors?.description} />
      </div>

      <div className="grid gap-2">
        <Label>Synced Providers</Label>
        <div className="flex flex-wrap gap-1">
          {tag.providerIds.length === 0 ? (
            <span className="text-sm text-muted-foreground">Not synced to any provider</span>
          ) : (
            tag.providerIds.map((p) => (
              <Badge key={p.sequencerId} variant="secondary">
                {formatSequencerType(p.providerName)}
              </Badge>
            ))
          )}
        </div>
        <p className="text-xs text-muted-foreground">
          Provider sync is configured at creation time.
        </p>
      </div>

      <SubmitButton isPending={false}>Save Changes</SubmitButton>
    </form>
  );
}
