import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/constants";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">
            Welcome back, {session.user.name ?? "there"}!
          </h2>
          <p className="text-muted-foreground mt-1">
            Here&apos;s an overview of your mailbox activity.
          </p>
        </div>
      </div>
    </div>
  );
}
