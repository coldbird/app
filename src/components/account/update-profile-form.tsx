"use client";

import { useActionState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { updateProfileAction } from "@/actions/account.actions";
import type { ActionResult } from "@/types";
import { toast } from "sonner";
import { FormErrorBanner, FieldError, SubmitButton } from "@/components/shared";

const initialState: ActionResult = { success: false };

export function UpdateProfileForm({
  defaultName,
  defaultEmail,
}: {
  defaultName: string;
  defaultEmail: string;
}) {
  const [state, formAction, isPending] = useActionState(updateProfileAction, initialState);

  useEffect(() => {
    if (state.success) toast.success("Profile updated successfully.");
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Update your name and email address.</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" type="text" defaultValue={defaultName} required disabled={isPending} autoComplete="name" />
            <FieldError errors={state.fieldErrors?.name} />
          </div>

          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" defaultValue={defaultEmail} required disabled={isPending} autoComplete="email" />
            <FieldError errors={state.fieldErrors?.email} />
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton isPending={isPending}>Save changes</SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
