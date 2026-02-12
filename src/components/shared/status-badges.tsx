import { Badge } from "@/components/ui/badge";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { MAILBOX_STATUS_CONFIG, MAILBOX_PROVIDER_CONFIG } from "@/lib/ui-constants";

/** Colored dot indicator for mailbox status */
export function StatusDot({ status }: { status: string }) {
  const config = MAILBOX_STATUS_CONFIG[status] ?? MAILBOX_STATUS_CONFIG.PENDING;
  return <span className={`inline-block size-2 rounded-full ${config.color} bg-current`} />;
}

/** Badge with status colors for mailbox status */
export function StatusBadge({ status }: { status: string }) {
  const config = MAILBOX_STATUS_CONFIG[status];
  return (
    <Badge variant="outline" className={`text-xs font-medium ${config?.bg ?? ""}`}>
      <StatusDot status={status} />
      <span className="ml-1.5">{config?.label ?? status}</span>
    </Badge>
  );
}

/** Square icon showing provider initial with tooltip */
export function ProviderBadge({ provider }: { provider: string }) {
  const config = MAILBOX_PROVIDER_CONFIG[provider] ?? MAILBOX_PROVIDER_CONFIG.SMTP;
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <span className="inline-flex size-7 items-center justify-center rounded-md border bg-muted/50 text-xs font-semibold text-muted-foreground">
          {config.icon}
        </span>
      </TooltipTrigger>
      <TooltipContent>{config.label}</TooltipContent>
    </Tooltip>
  );
}
