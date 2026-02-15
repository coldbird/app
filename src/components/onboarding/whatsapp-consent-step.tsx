"use client";

import { useTransition } from "react";
import { Button } from "@/components/ui/button";
import { IconBrandWhatsapp, IconBellOff, IconLoader2 } from "@tabler/icons-react";
import { cn } from "@/lib/utils";
import { toast } from "sonner";
import { saveWhatsappConsentAction } from "@/actions/onboarding.actions";

interface WhatsappConsentStepProps {
  readonly onAdvance: () => void;
}

export function WhatsappConsentStep({ onAdvance }: WhatsappConsentStepProps) {
  const [isPending, startTransition] = useTransition();

  function handleChoice(consent: boolean) {
    startTransition(async () => {
      const result = await saveWhatsappConsentAction({ consent });
      if (result.success) {
        onAdvance();
      } else {
        toast.error(result.error ?? "Something went wrong.");
      }
    });
  }

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-1 gap-3">
        <Button
          variant="outline"
          className={cn("h-auto min-h-16 justify-start gap-4 px-6 py-4 text-left")}
          disabled={isPending}
          onClick={() => handleChoice(true)}
        >
          {isPending ? (
            <IconLoader2 className="size-6 shrink-0 animate-spin" />
          ) : (
            <IconBrandWhatsapp className="size-6 shrink-0 text-green-500" />
          )}
          <div>
            <p className="font-medium">Yes, notify me on WhatsApp</p>
            <p className="text-xs text-muted-foreground">
              Get important alerts and tips directly on WhatsApp.
            </p>
          </div>
        </Button>

        <Button
          variant="outline"
          className={cn("h-auto min-h-16 justify-start gap-4 px-6 py-4 text-left")}
          disabled={isPending}
          onClick={() => handleChoice(false)}
        >
          <IconBellOff className="size-6 shrink-0 text-muted-foreground" />
          <div>
            <p className="font-medium">No thanks</p>
            <p className="text-xs text-muted-foreground">
              You can always enable this later in settings.
            </p>
          </div>
        </Button>
      </div>
    </div>
  );
}
