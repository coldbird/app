"use client";

import { IconSend, IconLoader2 } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { sendBillingPaymentDetailsAction } from "@/actions/billing.actions";
import { useServerAction } from "@/hooks/use-server-action";

interface SendPaymentDetailsButtonProps {
  readonly userId: string;
}

export function SendPaymentDetailsButton({ userId }: SendPaymentDetailsButtonProps) {
  const { execute, isPending } = useServerAction({
    successMessage: "Payment details email sent.",
    refresh: false,
  });

  return (
    <Button
      size="sm"
      onClick={() => execute(() => sendBillingPaymentDetailsAction(userId))}
      disabled={isPending}
    >
      {isPending ? <IconLoader2 className="size-4 animate-spin" /> : <IconSend className="size-4" />}
      Send Payment Details
    </Button>
  );
}