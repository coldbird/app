"use client";

import { useActionState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { changePasswordAction } from "@/actions/account.actions";
import type { ActionResult } from "@/types";
import { toast } from "sonner";
import { FormErrorBanner, FieldError, SubmitButton } from "@/components/shared";

const initialState: ActionResult = { success: false };

export function ChangePasswordForm() {
  const [state, formAction, isPending] = useActionState(changePasswordAction, initialState);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state.success) {
      toast.success("Password changed successfully.");
      if (formRef.current) formRef.current.reset();
    }
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Password</CardTitle>
        <CardDescription>Change your password. You&apos;ll need your current password to set a new one.</CardDescription>
      </CardHeader>
      <form action={formAction} ref={formRef}>
        <CardContent className="space-y-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="currentPassword">Current password</Label>
            <Input id="currentPassword" name="currentPassword" type="password" required disabled={isPending} autoComplete="current-password" />
            <FieldError errors={state.fieldErrors ? state.fieldErrors.currentPassword : undefined} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="newPassword">New password</Label>
            <Input id="newPassword" name="newPassword" type="password" required disabled={isPending} autoComplete="new-password" />
            <FieldError errors={state.fieldErrors ? state.fieldErrors.newPassword : undefined} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm new password</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" required disabled={isPending} autoComplete="new-password" />
            <FieldError errors={state.fieldErrors ? state.fieldErrors.confirmPassword : undefined} />
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton isPending={isPending}>Change password</SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
