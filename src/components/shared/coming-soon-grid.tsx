import {
  Card,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ComponentType } from "react";

interface ComingSoonSection {
  readonly title: string;
  readonly description: string;
  readonly icon: ComponentType<{ className?: string }>;
}

interface ComingSoonGridProps {
  title: string;
  description: string;
  sections: readonly ComingSoonSection[];
}

/**
 * Reusable "coming soon" grid layout for placeholder pages.
 * Eliminates identical analytics & settings page structures.
 */
export function ComingSoonGrid({ title, description, sections }: ComingSoonGridProps) {
  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-6 py-4 md:gap-8 md:py-6">
        <div className="px-4 lg:px-6">
          <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
          <p className="text-muted-foreground mt-1">{description}</p>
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
