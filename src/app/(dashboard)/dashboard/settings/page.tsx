import {
  IconCreditCard,
  IconPackage,
  IconBell,
  IconPalette,
} from "@tabler/icons-react";
import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getHealthSettings } from "@/services/health-dashboard.service";
import { serializeForClient } from "@/lib/utils";
import { Card, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { HealthSettingsCard } from "@/components/health/health-settings-card";

const comingSoonSections = [
  {
    title: "Payment Methods",
    description: "Manage your payment methods and billing info.",
    icon: IconCreditCard,
  },
  {
    title: "Orders",
    description: "View and manage your order history.",
    icon: IconPackage,
  },
  {
    title: "Notifications",
    description: "Configure how you receive notifications.",
    icon: IconBell,
  },
  {
    title: "Appearance",
    description: "Customize the look and feel of your dashboard.",
    icon: IconPalette,
  },
] as const;

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const settings = await getHealthSettings(session.user.id);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Settings</h2>
          <p className="text-muted-foreground mt-1">
            Manage your preferences and configurations.
          </p>
        </div>
        <div className="grid gap-6 px-4 lg:px-6">
          <HealthSettingsCard settings={serializeForClient(settings)} />

          <div className="grid gap-4 sm:grid-cols-2">
            {comingSoonSections.map((section) => (
              <Card
                key={section.title}
                className="relative overflow-hidden opacity-60"
              >
                <CardHeader>
                  <div className="flex items-center gap-3">
                    <div className="bg-muted flex h-10 w-10 items-center justify-center rounded-lg">
                      <section.icon className="h-5 w-5" />
                    </div>
                    <div>
                      <CardTitle className="text-base">{section.title}</CardTitle>
                      <CardDescription>{section.description}</CardDescription>
                    </div>
                  </div>
                  <div className="bg-muted text-muted-foreground mt-3 inline-flex w-fit items-center rounded-full px-3 py-1 text-xs font-medium">
                    Coming soon
                  </div>
                </CardHeader>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
