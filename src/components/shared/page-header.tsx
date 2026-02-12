interface PageHeaderProps {
  title: string;
  description: string;
  children?: React.ReactNode;
}

/**
 * Standard page header with title + description + optional action slot.
 * Replaces 6+ duplicated h2+p patterns across list and detail pages.
 */
export function PageHeader({ title, description, children }: PageHeaderProps) {
  return (
    <div className="flex items-center justify-between px-4 lg:px-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
        <p className="text-muted-foreground mt-1">{description}</p>
      </div>
      {children}
    </div>
  );
}
