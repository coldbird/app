import {
  Card,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { IconCircleCheck } from "@tabler/icons-react";
import Link from "next/link";

interface AuthSuccessCardProps {
  title: string;
  description: string;
  linkHref: string;
  linkLabel: string;
}

/**
 * Success card shown after auth actions (signup, forgot password, reset, verify).
 * Replaces 3+ duplicated CheckCircle2 + Card patterns in auth forms.
 */
export function AuthSuccessCard({
  title,
  description,
  linkHref,
  linkLabel,
}: AuthSuccessCardProps) {
  return (
    <Card>
      <CardHeader className="space-y-1 text-center">
        <IconCircleCheck className="mx-auto size-12 text-green-500" />
        <CardTitle className="text-2xl font-bold">{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardFooter className="justify-center">
        <Link
          href={linkHref}
          className="text-sm font-medium text-primary underline-offset-4 hover:underline"
        >
          {linkLabel}
        </Link>
      </CardFooter>
    </Card>
  );
}
