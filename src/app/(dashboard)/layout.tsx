import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/constants";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { OnboardingWrapper } from "@/components/onboarding/onboarding-wrapper";
import { findOrCreateOnboarding } from "@/repositories/onboarding.repository";
import { isPhoneVerificationEnabled } from "@/lib/phone-verification";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  if (!session?.user?.id) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  const user = {
    name: session.user.name ?? "User",
    email: session.user.email ?? "",
    avatar: session.user.image ?? "",
  };

  // Ensure onboarding record exists (creates for legacy users who signed up before onboarding was added)
  const onboarding = await findOrCreateOnboarding(session.user.id);
  const onboardingStep = onboarding.currentStep;
  // New signups: record created within last 60s and still on first step
  const now = new Date();
  const isNewUser =
    onboardingStep === "PHONE_VERIFICATION" &&
    now.getTime() - onboarding.createdAt.getTime() < 60_000;

  return (
    <TooltipProvider>
      <SidebarProvider
        style={
          {
            "--sidebar-width": "calc(var(--spacing) * 72)",
            "--header-height": "calc(var(--spacing) * 12)",
          } as React.CSSProperties
        }
      >
        <AppSidebar variant="inset" user={user} />
        <SidebarInset>
          <SiteHeader />
          <OnboardingWrapper
            onboardingStep={onboardingStep}
            isNewUser={isNewUser}
            phoneVerificationEnabled={isPhoneVerificationEnabled()}
          />
          <div className="flex flex-1 flex-col">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
