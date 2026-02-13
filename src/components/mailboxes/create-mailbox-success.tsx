"use client";

import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  IconArrowRight,
  IconUsers,
  IconWorld,
  IconUserCircle,
  IconMail,
  IconCircleCheck,
} from "@tabler/icons-react";

interface CreateMailboxSuccessProps {
  createdEmail: string;
  onDifferentCustomer: () => void;
  onDifferentDomain: () => void;
  onDifferentProfile: () => void;
  onSameProfile: () => void;
  onClose: () => void;
  /** When true, hides the "Different customer" action (used when customer is locked). */
  hideCustomerAction?: boolean;
}

const NEXT_ACTIONS = [
  {
    key: "customer",
    icon: IconUsers,
    color: "bg-blue-500/10 text-blue-600",
    label: "Different customer",
    description: "Start fresh with a new customer",
  },
  {
    key: "domain",
    icon: IconWorld,
    color: "bg-purple-500/10 text-purple-600",
    label: "Different domain",
    description: "Same customer, pick another domain",
  },
  {
    key: "profile",
    icon: IconUserCircle,
    color: "bg-orange-500/10 text-orange-600",
    label: "Different virtual profile",
    description: "Same customer & domain, new profile",
  },
  {
    key: "same",
    icon: IconMail,
    color: "bg-green-500/10 text-green-600",
    label: "Same virtual profile",
    description: "Keep everything, just add another email",
  },
] as const;

/**
 * Success view shown after creating a mailbox.
 * Presents continuation actions to streamline bulk creation.
 */
export function CreateMailboxSuccess({
  createdEmail,
  onDifferentCustomer,
  onDifferentDomain,
  onDifferentProfile,
  onSameProfile,
  onClose,
  hideCustomerAction,
}: CreateMailboxSuccessProps) {
  const handlers: Record<string, () => void> = {
    customer: onDifferentCustomer,
    domain: onDifferentDomain,
    profile: onDifferentProfile,
    same: onSameProfile,
  };

  const visibleActions = hideCustomerAction
    ? NEXT_ACTIONS.filter((a) => a.key !== "customer")
    : NEXT_ACTIONS;

  return (
    <div className="flex flex-col items-center py-2">
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-green-500/15">
        <IconCircleCheck className="size-8 text-green-600" />
      </div>
      <h3 className="text-lg font-semibold">Mailbox Created!</h3>
      <p className="mt-1 text-sm text-muted-foreground text-center">
        <span className="font-medium text-foreground">{createdEmail}</span>{" "}
        has been created successfully.
      </p>

      <Separator className="my-5 w-full" />

      <p className="mb-3 text-sm font-medium text-muted-foreground">
        What would you like to do next?
      </p>
      <div className="grid w-full gap-2">
        {visibleActions.map((action) => (
          <Button
            key={action.key}
            variant="outline"
            className="justify-between h-auto py-3 px-4"
            onClick={handlers[action.key]}
          >
            <div className="flex items-center gap-3">
              <div className={`flex size-8 items-center justify-center rounded-md ${action.color}`}>
                <action.icon className="size-4" />
              </div>
              <div className="text-left">
                <div className="text-sm font-medium">{action.label}</div>
                <div className="text-xs text-muted-foreground">{action.description}</div>
              </div>
            </div>
            <IconArrowRight className="size-4 text-muted-foreground" />
          </Button>
        ))}
      </div>

      <Separator className="my-4 w-full" />

      <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={onClose}>
        Done, close dialog
      </Button>
    </div>
  );
}
