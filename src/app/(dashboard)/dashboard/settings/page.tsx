import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { getHealthSettings } from "@/services/health-dashboard.service";
import { serializeForClient } from "@/lib/utils";
import { PageHeader } from "@/components/shared";
import { HealthSettingsCard } from "@/components/health/health-settings-card";
import { ThemeSwitcherCard } from "@/components/settings/theme-switcher-card";
import { Separator } from "@/components/ui/separator";

export default async function SettingsPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const settings = await getHealthSettings(session.user.id);

  return (
    <div className="flex flex-1 flex-col gap-6 p-6">
      <PageHeader
        title="Settings"
        description="Manage your preferences and configurations."
      />

      <Separator />

      <div className="grid gap-6">
        <HealthSettingsCard settings={serializeForClient(settings)} />
        <ThemeSwitcherCard />
      </div>
    </div>
  );
}
