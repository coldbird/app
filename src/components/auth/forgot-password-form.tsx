"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { forgotPasswordAction } from "@/actions/forgot-password.actions";
import type { ActionResult } from "@/types";
import { AUTH_ROUTES } from "@/lib/constants";
import { FormErrorBanner, FieldError, SubmitButton, AuthSuccessCard } from "@/components/shared";

const initialState: ActionResult = { success: false };

export function ForgotPasswordForm() {
  const [state, formAction, isPending] = useActionState(forgotPasswordAction, initialState);

  if (state.success) {
    return (
      <AuthSuccessCard
        title="Check your email"
        description="If an account exists with that email, we've sent a password reset link. Please check your inbox."
        linkHref={AUTH_ROUTES.LOGIN}
        linkLabel="Back to sign in"
      />
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">Forgot password</CardTitle>
        <CardDescription>Enter your email address and we&apos;ll send you a link to reset your password</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@example.com" required disabled={isPending} autoComplete="email" />
            <FieldError errors={state.fieldErrors?.email} />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4">
          <SubmitButton isPending={isPending} fullWidth>Send reset link</SubmitButton>
          <Link href={AUTH_ROUTES.LOGIN} className="text-center text-sm text-muted-foreground hover:text-primary underline-offset-4 hover:underline">
            Back to sign in
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
