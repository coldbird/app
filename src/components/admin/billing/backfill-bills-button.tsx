"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { IconRefresh } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { backfillMissingBillsAction } from "@/actions/billing.actions";

interface BackfillBillsButtonProps {
  readonly userId: string;
  /** ISO date string from BillingProfile.billingStartDate — used as default */
  readonly billingStartDate: string;
}

export function BackfillBillsButton({ userId, billingStartDate }: BackfillBillsButtonProps) {
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const router = useRouter();

  // Default "from" month = same as billingStartDate but treated as "month to start from"
  // Format for <input type="month">: "YYYY-MM"
  const defaultMonth = billingStartDate.slice(0, 7); // "2026-04"
  const [fromMonth, setFromMonth] = useState(defaultMonth);

  function handleGenerate() {
    // Convert "YYYY-MM" to first of that month in UTC
    const fromDateIso = `${fromMonth}-01T00:00:00.000Z`;

    startTransition(async () => {
      const result = await backfillMissingBillsAction(userId, fromDateIso);
      setOpen(false);
      if (result.success && result.data) {
        const { generated, errors } = result.data;
        if (generated === 0 && errors.length === 0) {
          toast.info("No missing bills found. All periods are up to date.");
        } else {
          if (generated > 0) {
            toast.success(
              `Generated ${generated} missing bill${generated === 1 ? "" : "s"}.`,
            );
          }
          if (errors.length > 0) {
            toast.error(
              `${errors.length} period${errors.length === 1 ? "" : "s"} failed to generate.`,
            );
          }
        }
        router.refresh();
      } else {
        toast.error(result.error ?? "Failed to generate missing bills.");
      }
    });
  }

  return (
    <Popover open={open} onOpenChange={setOpen}>
      <PopoverTrigger asChild>
        <Button variant="secondary" size="sm">
          <IconRefresh className="size-4" />
          Generate Missing Bills
        </Button>
      </PopoverTrigger>
      <PopoverContent className="w-72" align="end">
        <div className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-medium">Generate bills from</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Bills will be generated for every billing cycle from this month up to today.
            </p>
          </div>
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="from-month" className="text-xs">
              Starting month
            </Label>
            <Input
              id="from-month"
              type="month"
              value={fromMonth}
              onChange={(e) => setFromMonth(e.target.value)}
              max={new Date().toISOString().slice(0, 7)}
            />
          </div>
          <Button
            size="sm"
            disabled={isPending || !fromMonth}
            onClick={handleGenerate}
          >
            {isPending ? "Generating…" : "Generate"}
          </Button>
        </div>
      </PopoverContent>
    </Popover>
  );
}
