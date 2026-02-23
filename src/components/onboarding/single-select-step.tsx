"use client";

import { useState, useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconLoader2 } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { OtherInput } from "@/components/onboarding/other-input";
import type { OnboardingOption } from "@/components/onboarding/onboarding-constants";
import type { ActionResult } from "@/types";

interface SingleSelectStepProps {
  readonly options: readonly OnboardingOption[];
  readonly onSave: (value: string, otherText?: string) => Promise<ActionResult>;
  readonly onAdvance: () => void;
  readonly otherPlaceholder?: string;
}

export function SingleSelectStep({ options, onSave, onAdvance, otherPlaceholder }: SingleSelectStepProps) {
  const [selected, setSelected] = useState<string | null>(null);
  const [otherText, setOtherText] = useState("");
  const [isPending, startTransition] = useTransition();

  const isOther = selected === "other";
  const canSubmitOther = isOther && otherText.trim().length >= 1;

  function handleSelect(id: string) {
    setSelected(id);

    if (id !== "other") {
      startTransition(async () => {
        const result = await onSave(id);
        if (result.success) {
          onAdvance();
        } else {
          toast.error(result.error ? result.error : "Something went wrong.");
          setSelected(null);
        }
      });
    }
  }

  function handleOtherSubmit() {
    if (!canSubmitOther) return;
    startTransition(async () => {
      const result = await onSave("other", otherText.trim());
      if (result.success) {
        onAdvance();
      } else {
        toast.error(result.error ? result.error : "Something went wrong.");
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-2 gap-2">
        {options.map((option) => {
          const Icon = option.icon;
          const active = selected === option.id;
          return (
            <Button
              key={option.id}
              variant={active ? "default" : "outline"}
              className={cn(
                "h-auto min-h-12 justify-start gap-3 whitespace-normal px-4 py-3 text-left",
                active && "ring-2 ring-primary/50",
              )}
              disabled={isPending && !active}
              onClick={() => handleSelect(option.id)}
            >
              {isPending && active && option.id !== "other" ? (
                <IconLoader2 className="size-5 shrink-0 animate-spin" />
              ) : (
                <Icon className="size-5 shrink-0" />
              )}
              <span className="text-sm leading-snug">{option.label}</span>
            </Button>
          );
        })}
      </div>

      {otherPlaceholder && (
        <OtherInput
          visible={isOther}
          value={otherText}
          onChange={setOtherText}
          placeholder={otherPlaceholder}
          onSubmit={handleOtherSubmit}
        />
      )}

      {isOther && (
        <Button
          className="w-full"
          disabled={!canSubmitOther || isPending}
          onClick={handleOtherSubmit}
        >
          {isPending ? (
            <IconLoader2 className="mr-2 size-4 animate-spin" />
          ) : null}
          Continue
        </Button>
      )}
    </div>
  );
}
