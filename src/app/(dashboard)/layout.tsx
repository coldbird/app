import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { AUTH_ROUTES } from "@/lib/constants";
import { AppSidebar } from "@/components/app-sidebar";
import { SiteHeader } from "@/components/site-header";
import { SidebarInset, SidebarProvider } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { OnboardingWrapper } from "@/components/onboarding/onboarding-wrapper";
import { findOnboardingByUserId } from "@/repositories/onboarding.repository";

export default async function DashboardLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const session = await auth();

  if (!session?.user) {
    redirect(AUTH_ROUTES.LOGIN);
  }

  const user = {
    name: session.user.name ?? "User",
    email: session.user.email ?? "",
    avatar: session.user.image ?? "",
  };

  // Check onboarding status
  const onboarding = await findOnboardingByUserId(session.user.id!);
  const onboardingStep = onboarding?.currentStep ?? null;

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
          <div className="flex flex-1 flex-col">{children}</div>
        </SidebarInset>
        <OnboardingWrapper onboardingStep={onboardingStep} />
      </SidebarProvider>
    </TooltipProvider>
  );
}
