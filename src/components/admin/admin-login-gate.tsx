"use client";

import { useActionState } from "react";
import { IconLock, IconShieldCheck } from "@tabler/icons-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SubmitButton, FormErrorBanner } from "@/components/shared";
import { adminLoginAction } from "@/actions/admin.actions";
import type { ActionResult } from "@/types";

const initialState: ActionResult = { success: false };

export function AdminLoginGate() {
  const [state, formAction, isPending] = useActionState(adminLoginAction, initialState);

  return (
    <div className="relative flex min-h-screen flex-1 items-center justify-center p-4">
      {/* Background pattern */}
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,_var(--tw-gradient-stops))] from-primary/5 via-transparent to-transparent" />
      <div className="pointer-events-none absolute left-1/4 top-1/4 size-96 rounded-full bg-primary/3 blur-3xl" />
      <div className="pointer-events-none absolute bottom-1/4 right-1/4 size-80 rounded-full bg-primary/3 blur-3xl" />

      <Card className="relative w-full max-w-sm overflow-hidden shadow-lg">
        {/* Top accent bar */}
        <div className="h-1 bg-gradient-to-r from-primary/60 via-primary to-primary/60" />
        <CardHeader className="pb-4 text-center">
          <div className="mx-auto mb-3 flex size-14 items-center justify-center rounded-2xl bg-gradient-to-br from-primary/20 to-primary/10 shadow-sm">
            <IconShieldCheck className="size-7 text-primary" />
          </div>
          <CardTitle className="text-xl">Admin Access</CardTitle>
          <CardDescription>
            Enter admin credentials to manage mailbox setup.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <FormErrorBanner state={state} />
          <form action={formAction} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                name="email"
                type="email"
                placeholder="admin@example.com"
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                name="password"
                type="password"
                required
              />
            </div>
            <SubmitButton isPending={isPending} fullWidth>
              <IconLock className="mr-2 size-4" />
              Sign In
            </SubmitButton>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
