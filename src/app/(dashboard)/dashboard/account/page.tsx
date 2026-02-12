import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/constants";
import { UpdateProfileForm } from "@/components/account/update-profile-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";

export default async function AccountPage() {
  const session = await auth();

  if (!session?.user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Account</h2>
          <p className="text-muted-foreground mt-1">
            Manage your account details and password.
          </p>
        </div>
        <div className="grid gap-6 px-4 lg:px-6">
          <UpdateProfileForm
            defaultName={session.user.name ?? ""}
            defaultEmail={session.user.email ?? ""}
          />
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
