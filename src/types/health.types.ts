// ─── Health Monitoring Types ────────────────────────────────────────────
// Flat, serializable types for passing health data from server to client.

export interface HealthSummary {
  readonly totalActive: number;
  readonly totalDegraded: number;
  readonly totalHealthy: number;
  readonly degradedDomains: number;
}

export interface HealthMailboxItem {
  readonly id: string;
  readonly emailAddress: string;
  readonly healthScore: number | null;
  readonly isDegraded: boolean;
  readonly lastHealthCheck: string | null;
  readonly degradedAt: string | null;
  readonly domain: { readonly id: string; readonly name: string };
  readonly virtualProfile: {
    readonly id: string;
    readonly firstName: string;
    readonly lastName: string;
  };
}

export interface HealthDomainItem {
  readonly id: string;
  readonly name: string;
  readonly isDegraded: boolean;
  readonly degradedMailboxCount: number;
  readonly totalActiveMailboxCount: number;
  readonly customer?: { readonly id: string; readonly name: string };
}

export interface HealthDashboardData {
  readonly summary: HealthSummary;
  readonly degradedMailboxes: readonly HealthMailboxItem[];
  readonly degradedDomains: readonly HealthDomainItem[];
}

export interface HealthSettingsData {
  readonly autoSuspend: boolean;
  readonly inboxRateThreshold: number;
  readonly domainDegradationRatio: number;
}
