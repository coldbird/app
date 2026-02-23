"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { IconLoader2, IconCheck } from "@tabler/icons-react";
import { cn, errorFallback } from "@/lib/utils";
import { toast } from "sonner";
import { OtherInput } from "@/components/onboarding/other-input";
import type { OnboardingOption } from "@/components/onboarding/onboarding-constants";
import type { ActionResult } from "@/types";

interface GoalsStepProps {
  readonly options: readonly OnboardingOption[];
  readonly onSave: (goals: string[], otherText?: string, notes?: string) => Promise<ActionResult>;
  readonly onAdvance: () => void;
  readonly otherPlaceholder?: string;
}

export function GoalsStep({ options, onSave, onAdvance, otherPlaceholder }: GoalsStepProps) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [otherText, setOtherText] = useState("");
  const [notes, setNotes] = useState("");
  const [isPending, startTransition] = useTransition();

  const hasOther = selected.has("other");
  const otherValid = !hasOther || otherText.trim().length >= 2;
  const canSubmit = selected.size > 0 && otherValid;

  function toggleOption(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
        if (id === "other") setOtherText("");
      } else {
        next.add(id);
      }
      return next;
    });
  }

  function handleSubmit() {
    startTransition(async () => {
      const values = Array.from(selected);
      const result = await onSave(
        values,
        hasOther ? otherText.trim() : undefined,
        notes.trim() || undefined,
      );
      if (result.success) {
        onAdvance();
      } else {
        toast.error(errorFallback(result.error, "Something went wrong."));
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const Icon = option.icon;
          const active = selected.has(option.id);
          return (
            <Button
              key={option.id}
              variant={active ? "default" : "outline"}
              className={cn(
                "h-auto min-h-12 justify-start gap-3 px-4 py-3 text-left",
                active && "ring-2 ring-primary/50",
              )}
              disabled={isPending}
              onClick={() => toggleOption(option.id)}
            >
              {active ? (
                <IconCheck className="size-5 shrink-0" />
              ) : (
                <Icon className="size-5 shrink-0" />
              )}
              <span className="text-sm">{option.label}</span>
            </Button>
          );
        })}
      </div>

      {otherPlaceholder && (
        <OtherInput
          visible={hasOther}
          value={otherText}
          onChange={setOtherText}
          placeholder={otherPlaceholder}
        />
      )}

      <Textarea
        value={notes}
        onChange={(e) => setNotes(e.target.value)}
        placeholder="Any additional notes? (optional)"
        rows={3}
        maxLength={1000}
        className="resize-none"
      />

      <Button
        className="w-full"
        disabled={!canSubmit || isPending}
        onClick={handleSubmit}
      >
        {isPending ? (
          <IconLoader2 className="mr-2 size-4 animate-spin" />
        ) : null}
        Complete Setup
      </Button>
    </div>
  );
}
