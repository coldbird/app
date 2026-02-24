import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { UpdateProfileForm } from "@/components/account/update-profile-form";
import { ChangeEmailForm } from "@/components/account/change-email-form";
import { ChangePasswordForm } from "@/components/account/change-password-form";
import { CommunicationSettingsForm } from "@/components/account/communication-settings-form";
import { findOrCreateOnboarding } from "@/repositories/onboarding.repository";

export default async function AccountPage() {
  // Layout already ensures auth — we just need session data for the form defaults
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const user = session.user;
  const onboarding = await findOrCreateOnboarding(user.id);
  const nameVal = user.name;
  const emailVal = user.email;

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
            defaultName={nameVal ? nameVal : ""}
          />
          <ChangeEmailForm
            currentEmail={emailVal ? emailVal : ""}
          />
          <CommunicationSettingsForm
            phone={onboarding.phone}
            phoneVerified={onboarding.phoneVerified}
            whatsappConsent={onboarding.whatsappConsent}
            detectedCountry={onboarding.country ?? undefined}
          />
          <ChangePasswordForm />
        </div>
      </div>
    </div>
  );
}
