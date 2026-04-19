"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { IconMailForward } from "@tabler/icons-react";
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
    <Card className="shadow-md">
      <CardHeader className="space-y-3 text-center pb-2">
        <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-primary/10">
          <IconMailForward className="size-6 text-primary" />
        </div>
        <div className="space-y-1">
          <CardTitle className="text-2xl font-bold">Forgot password?</CardTitle>
          <CardDescription>Enter your email and we&apos;ll send you a reset link</CardDescription>
        </div>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4 pt-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="email">Email address</Label>
            <Input id="email" name="email" type="email" placeholder="you@example.com" required disabled={isPending} autoComplete="email" />
            <FieldError errors={state.fieldErrors?.email} />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4 pt-2">
          <br/>
          <SubmitButton isPending={isPending} loadingText="Sending…" fullWidth>Send reset link</SubmitButton>
          <Link href={AUTH_ROUTES.LOGIN} className="text-center text-sm text-muted-foreground hover:text-primary underline-offset-4 hover:underline">
            ← Back to sign in
          </Link>
        </CardFooter>
      </form>
    </Card>
  );
}
