"use client";

import { useActionState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { signupAction } from "@/actions/signup.actions";
import type { ActionResult } from "@/types";
import { AUTH_ROUTES } from "@/lib/constants";
import { FormErrorBanner, FieldError, SubmitButton, AuthSuccessCard } from "@/components/shared";

const initialState: ActionResult = { success: false };

export function SignupForm() {
  const [state, formAction, isPending] = useActionState(signupAction, initialState);

  if (state.success) {
    return (
      <AuthSuccessCard
        title="Check your email"
        description="We've sent a verification link to your email address. Please click the link to verify your account."
        linkHref={AUTH_ROUTES.LOGIN}
        linkLabel="Back to sign in"
      />
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">Create an account</CardTitle>
        <CardDescription>Enter your details below to create your account</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" type="text" placeholder="John Doe" required disabled={isPending} autoComplete="name" />
            <FieldError errors={state.fieldErrors?.name} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" placeholder="you@example.com" required disabled={isPending} autoComplete="email" />
            <FieldError errors={state.fieldErrors?.email} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" placeholder="••••••••" required disabled={isPending} autoComplete="new-password" />
            <FieldError errors={state.fieldErrors?.password} />
            <p className="text-xs text-muted-foreground">Minimum 8 characters with uppercase, lowercase, and a number.</p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="confirmPassword">Confirm Password</Label>
            <Input id="confirmPassword" name="confirmPassword" type="password" placeholder="••••••••" required disabled={isPending} autoComplete="new-password" />
            <FieldError errors={state.fieldErrors?.confirmPassword} />
          </div>
        </CardContent>

        <CardFooter className="flex flex-col space-y-4">
          <SubmitButton isPending={isPending} fullWidth>Create account</SubmitButton>
          <p className="text-center text-sm text-muted-foreground">
            Already have an account?{" "}
            <Link href={AUTH_ROUTES.LOGIN} className="font-medium text-primary underline-offset-4 hover:underline">Sign in</Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
