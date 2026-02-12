import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  IconChartLine,
  IconChartPie,
  IconReportAnalytics,
  IconTrendingUp,
} from "@tabler/icons-react";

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
];

export default function AnalyticsPage() {
  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">Analytics</h2>
          <p className="text-muted-foreground mt-1">
            Insights into your email infrastructure performance.
          </p>
        </div>
        <div className="grid gap-4 px-4 sm:grid-cols-2 lg:px-6">
          {sections.map((section) => (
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
  );
}
