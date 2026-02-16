"use client";

import { useActionState, useEffect, useState } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { requestEmailChangeAction, verifyEmailChangeAction } from "@/actions/account.actions";
import type { ActionResult } from "@/types";
import { toast } from "sonner";
import { FormErrorBanner, FieldError, SubmitButton } from "@/components/shared";
import { IconArrowLeft } from "@tabler/icons-react";

const initialState: ActionResult = { success: false };

export function ChangeEmailForm({
  currentEmail,
}: {
  readonly currentEmail: string;
}) {
  const [step, setStep] = useState<"request" | "verify">("request");
  const [pendingEmail, setPendingEmail] = useState("");

  const [requestState, requestAction, isRequesting] = useActionState(
    async (prev: ActionResult, formData: FormData) => {
      const result = await requestEmailChangeAction(prev, formData);
      if (result.success) {
        setStep("verify");
        toast.success("Verification code sent! Check your new email inbox.");
      }
      return result;
    },
    initialState,
  );
  const [verifyState, verifyAction, isVerifying] = useActionState(verifyEmailChangeAction, initialState);

  useEffect(() => {
    if (verifyState.success) {
      toast.success("Email changed successfully! Please sign in again.");
      // Force page reload so session reflects new email
      window.location.reload();
    }
  }, [verifyState]);

  if (step === "verify") {
    return (
      <Card>
        <CardHeader>
          <CardTitle>Verify New Email</CardTitle>
          <CardDescription>
            Enter the 6-digit code we sent to <span className="font-medium text-foreground">{pendingEmail}</span>
          </CardDescription>
        </CardHeader>
        <form action={verifyAction}>
          <CardContent className="space-y-4">
            <FormErrorBanner state={verifyState} />

            <div className="space-y-2">
              <Label htmlFor="code">Verification Code</Label>
              <Input
                id="code"
                name="code"
                type="text"
                inputMode="numeric"
                pattern="[0-9]{6}"
                maxLength={6}
                placeholder="000000"
                required
                disabled={isVerifying}
                autoFocus
                autoComplete="one-time-code"
                className="text-center text-lg tracking-widest"
              />
              <FieldError errors={verifyState.fieldErrors?.code} />
            </div>

            <p className="text-sm text-muted-foreground">
              The code expires in 10 minutes.
            </p>
          </CardContent>
          <CardFooter className="flex justify-between">
            <button
              type="button"
              className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
              onClick={() => setStep("request")}
            >
              <IconArrowLeft className="size-4" />
              Back
            </button>
            <SubmitButton isPending={isVerifying}>Verify & Change Email</SubmitButton>
          </CardFooter>
        </form>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Email Address</CardTitle>
        <CardDescription>
          Change your email address. A 6-digit verification code will be sent to the new email.
        </CardDescription>
      </CardHeader>
      <form
        action={(formData) => {
          setPendingEmail(formData.get("email") as string);
          requestAction(formData);
        }}
      >
        <CardContent className="space-y-4">
          <FormErrorBanner state={requestState} />

          <div className="space-y-2">
            <Label htmlFor="current-email">Current Email</Label>
            <Input
              id="current-email"
              type="email"
              value={currentEmail}
              disabled
              className="bg-muted"
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">New Email</Label>
            <Input
              id="email"
              name="email"
              type="email"
              placeholder="Enter your new email address"
              required
              disabled={isRequesting}
              autoComplete="email"
            />
            <FieldError errors={requestState.fieldErrors?.email} />
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton isPending={isRequesting}>Send Verification Code</SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
