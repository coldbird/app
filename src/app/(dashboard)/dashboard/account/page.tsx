import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { UpdateProfileForm } from "@/components/account/update-profile-form";
import { SignInSecurityCard } from "@/components/settings/sign-in-security-card";
import { buildAccountUrl } from "@/lib/authentik-config";
import { AUTH_ROUTES } from "@/lib/constants";
import { CommunicationSettingsForm } from "@/components/account/communication-settings-form";
import { isPhoneVerificationEnabled } from "@/lib/phone-verification";
import { findOrCreateOnboarding } from "@/repositories/onboarding.repository";

export default async function AccountPage() {
  // Layout already ensures auth — we just need session data for the form defaults
  const session = await auth();
  if (!session?.user?.id) { redirect(AUTH_ROUTES.LOGIN); }
  const user = session.user;
  const onboarding = await findOrCreateOnboarding(user.id);
  const nameVal = user.name;

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Account</h2>
          <p className="text-muted-foreground mt-1">
            Manage your profile and sign-in settings.
          </p>
        </div>
        <div className="grid gap-6 px-4 lg:px-6">
          <UpdateProfileForm
            defaultName={nameVal ? nameVal : ""}
          />
          <SignInSecurityCard accountUrl={buildAccountUrl()} />
          {isPhoneVerificationEnabled() ? (
            <CommunicationSettingsForm
              phone={onboarding.phone}
              phoneVerified={onboarding.phoneVerified}
              whatsappConsent={onboarding.whatsappConsent}
              detectedCountry={onboarding.country ?? undefined}
            />
          ) : null}
        </div>
      </div>
    </div>
  );
}
