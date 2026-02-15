"use client";

import { useActionState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { updateNameAction } from "@/actions/account.actions";
import type { ActionResult } from "@/types";
import { toast } from "sonner";
import { FormErrorBanner, FieldError, SubmitButton } from "@/components/shared";

const initialState: ActionResult = { success: false };

export function UpdateProfileForm({
  defaultName,
}: {
  readonly defaultName: string;
}) {
  const [state, formAction, isPending] = useActionState(updateNameAction, initialState);

  useEffect(() => {
    if (state.success) toast.success("Name updated successfully.");
  }, [state]);

  return (
    <Card>
      <CardHeader>
        <CardTitle>Profile</CardTitle>
        <CardDescription>Update your display name.</CardDescription>
      </CardHeader>
      <form action={formAction}>
        <CardContent className="space-y-4">
          <FormErrorBanner state={state} />

          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" type="text" defaultValue={defaultName} required disabled={isPending} autoComplete="name" />
            <FieldError errors={state.fieldErrors?.name} />
          </div>
        </CardContent>
        <CardFooter>
          <SubmitButton isPending={isPending}>Save changes</SubmitButton>
        </CardFooter>
      </form>
    </Card>
  );
}
