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
  readonly degradationReason: string | null;
  readonly warmupStartedAt: string | null;
  readonly accountStatus: string | null;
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

// ─── Analytics Chart Types ──────────────────────────────────────────────

export type AnalyticsGranularity = "day" | "week" | "month";

export interface HealthAnalyticsPoint {
  readonly date: string;
  readonly sent: number;
  readonly landedInbox: number;
  readonly landedSpam: number;
  readonly replied: number;
  readonly inboxRate: number;
  readonly spamRate: number;
  readonly healthScore: number;
  readonly mailboxCount: number;
  readonly warmupScore: number | null;
  readonly dailyLimit: number | null;
}

export interface HealthTrend {
  readonly current: number;
  readonly previous: number;
  readonly delta: number;
  readonly direction: "up" | "down" | "flat";
}

export interface HealthAnalyticsTrends {
  readonly inboxRate: HealthTrend | null;
  readonly spamRate: HealthTrend | null;
  readonly replyRate: HealthTrend | null;
  readonly sentVolume: HealthTrend | null;
  readonly warmupScore: HealthTrend | null;
}

export interface HealthAnalyticsData {
  readonly points: readonly HealthAnalyticsPoint[];
  readonly trends: HealthAnalyticsTrends | null;
  readonly granularity: AnalyticsGranularity;
  readonly from: string;
  readonly to: string;
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly mailboxId?: string;
}

export interface HealthCustomerOption {
  readonly id: string;
  readonly name: string;
}

export interface HealthProfileOption {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly customerId: string;
}

export interface HealthDomainOption {
  readonly id: string;
  readonly name: string;
}

export interface HealthMailboxOption {
  readonly id: string;
  readonly emailAddress: string;
  readonly domainId: string;
}

// ─── Diagnosis Types ────────────────────────────────────────────────────

export type DiagnosisSeverity = "critical" | "warning" | "info";

export interface DiagnosisItem {
  readonly ruleId: string;
  readonly severity: DiagnosisSeverity;
  readonly title: string;
  readonly description: string;
  readonly recommendation: string;
}

export interface MailboxDiagnosis {
  readonly mailboxId: string;
  readonly emailAddress: string;
  readonly domainName: string;
  readonly healthScore: number | null;
  readonly diagnoses: readonly DiagnosisItem[];
}

// ─── Provider Comparison Types ──────────────────────────────────────────

export interface ProviderMetrics {
  readonly provider: string;
  readonly mailboxCount: number;
  readonly avgInboxRate: number;
  readonly avgSpamRate: number;
  readonly avgHealthScore: number;
  readonly totalSent: number;
  readonly totalReplied: number;
  readonly replyRate: number;
  readonly avgWarmupScore: number | null;
  readonly degradedCount: number;
}

// ─── ESP Deliverability Types ───────────────────────────────────────────

export interface EspPlacementCell {
  readonly sendingProvider: string;
  readonly receivingEsp: string;
  readonly inboxRate: number;
  readonly spamRate: number;
  readonly promotionsRate: number;
  readonly testCount: number;
}

export interface ReceivingEspBreakdown {
  readonly esp: string;
  readonly inboxCount: number;
  readonly spamCount: number;
  readonly promotionsCount: number;
  readonly otherCount: number;
  readonly totalCount: number;
  readonly inboxRate: number;
}

export interface MailboxProviderTrend {
  readonly date: string;
  readonly provider: string;
  readonly avgInboxRate: number;
  readonly avgSpamRate: number;
  readonly mailboxCount: number;
}

export interface EspDeliverabilityData {
  readonly placementMatrix: readonly EspPlacementCell[];
  readonly receivingBreakdown: readonly ReceivingEspBreakdown[];
  readonly providerTrends: readonly MailboxProviderTrend[];
}

export interface EspDeliverabilityFilters {
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly mailboxId?: string;
}

// ─── Sparkline Types ────────────────────────────────────────────────────

export interface SparklinePoint {
  readonly date: string;
  readonly inboxRate: number;
}

export interface MailboxSparklineData {
  readonly mailboxId: string;
  readonly points: readonly SparklinePoint[];
}

// ─── Heatmap Types ──────────────────────────────────────────────────────

export interface HeatmapCell {
  readonly mailboxId: string;
  readonly emailAddress: string;
  readonly date: string;
  readonly inboxRate: number;
}

// ─── Health Check Pipeline Types ────────────────────────────────────────

export interface HealthCheckResult {
  readonly checked: number;
  readonly degraded: number;
  readonly recovered: number;
  readonly errors: string[];
  readonly warnings: string[];
}

export interface ComputedMailboxHealth {
  readonly mailboxId: string;
  readonly email: string;
  readonly domainId: string;
  readonly userId: string;
  readonly totalSent: number;
  readonly totalInbox: number;
  readonly totalSpam: number;
  readonly totalReplied: number;
  readonly inboxRate: number;
  readonly spamRate: number;
  readonly healthScore: number;
  readonly isDegraded: boolean;
  readonly wasDegraded: boolean;
  readonly degradedAt: Date | null;
  readonly degradationReason: string | null;
  readonly warmupScore: number | null;
  readonly dailyLimit: number | null;
  readonly accountStatus: string | null;
}

export interface SpamTestInboxData {
  readonly inboxRate: number;
  readonly testCount: number;
  readonly inboxCount: number;
  readonly totalCount: number;
}

export interface HealthCheckProgress {
  readonly phase: "loading" | "fetching" | "processing" | "updating" | "done" | "error";
  readonly current: number;
  readonly total: number;
  readonly message: string;
  readonly result?: HealthCheckResult;
}

// ─── All-Mailboxes View Types ───────────────────────────────────────────

export interface AllMailboxHealthItem {
  readonly id: string;
  readonly emailAddress: string;
  readonly healthScore: number | null;
  readonly isDegraded: boolean;
  readonly lastHealthCheck: string | null;
  readonly domainName: string;
  readonly provider: string | null;
  readonly warmupStartedAt: string | null;
  readonly accountStatus: string | null;
  readonly sparkline: readonly SparklinePoint[];
}

// ─── Paginated All-Mailboxes Types ──────────────────────────────────────

export type MailboxHealthStatus = "all" | "degraded" | "healthy";

export interface AllMailboxesFilters {
  readonly search?: string;
  readonly customerId?: string;
  readonly profileId?: string;
  readonly domainId?: string;
  readonly provider?: string;
  readonly status?: MailboxHealthStatus;
  readonly warmupDaysMin?: number;
  readonly warmupDaysMax?: number;
  readonly page?: number;
}

export interface PaginatedMailboxHealth {
  readonly items: readonly AllMailboxHealthItem[];
  readonly total: number;
  readonly page: number;
  readonly pageSize: number;
  readonly hasMore: boolean;
}
