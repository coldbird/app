"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { resetPasswordAction } from "@/actions/reset-password.actions";
import type { ActionResult } from "@/types";
import { AUTH_ROUTES } from "@/lib/constants";
import { FormErrorBanner, FieldError, SubmitButton, AuthSuccessCard } from "@/components/shared";

const initialState: ActionResult = { success: false };

export function ResetPasswordForm() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") ?? "";

  const [state, formAction, isPending] = useActionState(resetPasswordAction, initialState);

  if (!token) {
    return (
      <Card>
        <CardHeader className="space-y-1 text-center">
          <CardTitle className="text-2xl font-bold">Invalid link</CardTitle>
          <CardDescription>This password reset link is invalid or has expired.</CardDescription>
        </CardHeader>
        <CardFooter className="justify-center">
          <Link href={AUTH_ROUTES.FORGOT_PASSWORD} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
            Request a new link
          </Link>
        </CardFooter>
      </Card>
    );
  }

  if (state.success) {
    return (
      <AuthSuccessCard
        title="Password updated"
        description="Your password has been successfully reset. You can now sign in with your new password."
        linkHref={AUTH_ROUTES.LOGIN}
        linkLabel="Sign in"
      />
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">Reset password</CardTitle>
        <CardDescription>Enter your new password below</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <input type="hidden" name="token" value={token} />
        <CardContent className="space-y-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="password">New Password</Label>
            <Input id="password" name="password" type="password" placeholder="••••••••" required disabled={isPending} autoComplete="new-password" />
            <FieldError errors={state.fieldErrors?.password} />
            <p className="text-xs text-muted-foreground">Minimum 8 characters with uppercase, lowercase, and a number.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm New Password</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" placeholder="••••••••" required disabled={isPending} autoComplete="new-password" />
            <FieldError errors={state.fieldErrors?.confirmPassword} />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4">
          <SubmitButton isPending={isPending} fullWidth>Reset password</SubmitButton>
          <Link href={AUTH_ROUTES.LOGIN} className="text-center text-sm text-muted-foreground hover:text-primary underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
