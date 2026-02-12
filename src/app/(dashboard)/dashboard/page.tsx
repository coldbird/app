import { auth, signOut } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/constants";

export default async function DashboardPage() {
  const session = await auth();

  if (!session?.user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-6 p-8">
      <h1 className="text-3xl font-bold">Dashboard</h1>
      <p className="text-muted-foreground">
        Welcome, {session.user.name ?? session.user.email}!
      </p>
      <form
        action={async () => {
          "use server";
          await signOut({ redirectTo: AUTH_ROUTES.LOGIN });
        }}
      >
        <button
          type="submit"
          className="rounded-md bg-destructive px-4 py-2 text-sm font-medium text-destructive-foreground hover:bg-destructive/90"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
