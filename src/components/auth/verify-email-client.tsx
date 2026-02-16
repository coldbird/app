"use client";

import { useEffect, useState, useCallback } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  Card, CardDescription, CardFooter, CardHeader, CardTitle,
} from "@/components/ui/card";
import { verifyEmailAction } from "@/actions/verify-email.actions";
import { AUTH_ROUTES } from "@/lib/constants";
import { IconLoader2, IconCircleX } from "@tabler/icons-react";
import { AuthSuccessCard } from "@/components/shared";

export function VerifyEmailClient() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token");

  const [status, setStatus] = useState<"loading" | "success" | "error">("loading");
  const [errorMessage, setErrorMessage] = useState("");

  const verify = useCallback(async () => {
    if (!token) {
      setStatus("error");
      setErrorMessage("Verification token is missing.");
      return;
    }
    const result = await verifyEmailAction(token);
    if (result.success) {
      setStatus("success");
    } else {
      setStatus("error");
      setErrorMessage(result.error ?? "Verification failed.");
    }
  }, [token]);

  // eslint-disable-next-line react-hooks/set-state-in-effect -- Intentional: run verification on mount
  useEffect(() => { verify(); }, [verify]);

  if (status === "loading") {
    return (
      <Card>
        <CardHeader className="space-y-1 text-center">
          <IconLoader2 className="mx-auto size-12 animate-spin text-muted-foreground" />
          <CardTitle className="text-2xl font-bold">Verifying your email</CardTitle>
          <CardDescription>Please wait while we verify your email address...</CardDescription>
        </CardHeader>
      </Card>
    );
  }

  if (status === "success") {
    return (
      <AuthSuccessCard
        title="Email verified!"
        description="Your email has been successfully verified. You can now sign in to your account."
        linkHref={AUTH_ROUTES.LOGIN}
        linkLabel="Sign in"
      />
    );
  }

  return (
    <Card>
      <CardHeader className="space-y-1 text-center">
        <IconCircleX className="mx-auto size-12 text-destructive" />
        <CardTitle className="text-2xl font-bold">Verification failed</CardTitle>
        <CardDescription>{errorMessage}</CardDescription>
      </CardHeader>
      <CardFooter className="justify-center">
        <Link href={AUTH_ROUTES.LOGIN} className="text-sm font-medium text-primary underline-offset-4 hover:underline">
          Back to sign in
        </Link>
      </CardFooter>
    </Card>
  );
}
