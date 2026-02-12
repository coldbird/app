import {
  IconChartLine,
  IconChartPie,
  IconReportAnalytics,
  IconTrendingUp,
} from "@tabler/icons-react";
import { ComingSoonGrid } from "@/components/shared";

const sections = [
  {
    title: "Mailbox Growth",
    description: "Track mailbox creation and activation trends over time.",
    icon: IconChartLine,
  },
  {
    title: "Provider Distribution",
    description: "See how mailboxes are distributed across G Suite, M365, SMTP.",
    icon: IconChartPie,
  },
  {
    title: "Warming Progress",
    description: "Monitor how many mailboxes are in each status stage.",
    icon: IconTrendingUp,
  },
  {
    title: "Customer Reports",
    description: "Generate and export per-customer infrastructure reports.",
    icon: IconReportAnalytics,
  },
] as const;

export default function AnalyticsPage() {
  return (
    <ComingSoonGrid
      title="Analytics"
      description="Insights into your email infrastructure performance."
      sections={sections}
    />
  );
}
