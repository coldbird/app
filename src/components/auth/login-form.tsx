import Link from "next/link";
import { IconAlertCircle, IconArrowRight } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { signInWithAuthentikAction } from "@/actions/auth.actions";
import { AUTH_ROUTES } from "@/lib/constants";

interface LoginFormProps {
  readonly callbackUrl?: string;
  readonly error?: string;
}

const ERROR_MESSAGES: Readonly<Record<string, string>> = {
  AccessDenied: "This account is not allowed to sign in. Contact support if you think this is a mistake.",
};
const DEFAULT_ERROR = "We couldn't sign you in. Please try again.";

export function LoginForm({ callbackUrl, error }: LoginFormProps) {
  return (
    <Card>
      <CardHeader className="space-y-1">
        <CardTitle className="text-2xl font-bold">Sign in</CardTitle>
        <CardDescription>Continue with your Authentik account to access coldBirds</CardDescription>
      </CardHeader>
      <form action={signInWithAuthentikAction}>
        <input type="hidden" name="callbackUrl" value={callbackUrl ?? ""} />
        <CardContent className="space-y-4">
          {error ? (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-md border border-destructive/30 bg-destructive/10 p-3 text-sm text-destructive"
            >
              <IconAlertCircle className="mt-0.5 size-4 shrink-0" aria-hidden />
              <span>{ERROR_MESSAGES[error] ?? DEFAULT_ERROR}</span>
            </div>
          ) : null}
        </CardContent>
        <CardFooter className="flex flex-col space-y-4">
          <Button type="submit" className="w-full">
            Continue with Authentik <IconArrowRight className="size-4" aria-hidden />
          </Button>
          <p className="text-center text-sm text-muted-foreground">
            New here?{" "}
            <Link href={AUTH_ROUTES.SIGNUP} className="font-medium text-primary underline-offset-4 hover:underline">
              Create an account
            </Link>
          </p>
        </CardFooter>
      </form>
    </Card>
  );
}
