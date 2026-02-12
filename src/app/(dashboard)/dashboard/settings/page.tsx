import {
  IconCreditCard,
  IconPackage,
  IconBell,
  IconPalette,
} from "@tabler/icons-react";
import { ComingSoonGrid } from "@/components/shared";

const sections = [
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

export default function SettingsPage() {
  return (
    <ComingSoonGrid
      title="Settings"
      description="Manage your preferences and configurations."
      sections={sections}
    />
  );
}
