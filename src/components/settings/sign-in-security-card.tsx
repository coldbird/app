import { IconExternalLink } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";

interface SignInSecurityCardProps {
  readonly accountUrl: string | null;
}

export function SignInSecurityCard({ accountUrl }: SignInSecurityCardProps) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>Sign-in &amp; security</CardTitle>
        <CardDescription>
          Your email, password, and multi-factor settings are managed in your Authentik account.
        </CardDescription>
      </CardHeader>
      {accountUrl ? (
        <CardContent>
          <Button asChild variant="outline">
            <a href={accountUrl} target="_blank" rel="noopener noreferrer">
              Manage account <IconExternalLink className="size-4" aria-hidden />
            </a>
          </Button>
        </CardContent>
      ) : null}
    </Card>
  );
}
