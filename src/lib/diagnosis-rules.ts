import type { DiagnosisSeverity } from "@/types/health.types";

// ─── Diagnosis Rule Config ──────────────────────────────────────────────
// Config-driven rule definitions. Add new rules here — no service changes needed.

interface DiagnosisContext {
  readonly inboxRate: number | null;
  readonly spamRate: number | null;
  readonly healthScore: number | null;
  readonly warmupScore: number | null;
  readonly dailyLimit: number | null;
  readonly accountStatus: string | null;
  readonly warmupAgeDays: number | null;
  readonly sent: number;
  readonly degradedDays: number | null;
}

interface DiagnosisRule {
  readonly id: string;
  readonly severity: DiagnosisSeverity;
  readonly title: string;
  readonly description: string;
  readonly recommendation: string;
  readonly evaluate: (ctx: DiagnosisContext) => boolean;
}

export type { DiagnosisContext };

export const DIAGNOSIS_RULES: readonly DiagnosisRule[] = [
  // ── Critical ──────────────────────────────────────────────────────
  {
    id: "account-banned",
    severity: "critical",
    title: "Account Banned by Provider",
    description: "This mailbox account has been banned by the email provider.",
    recommendation: "Contact the provider to appeal the ban or set up a replacement mailbox on a different domain.",
    evaluate: (ctx) => ctx.accountStatus === "banned",
  },
  {
    id: "account-disabled",
    severity: "critical",
    title: "Account Disabled",
    description: "This mailbox account has been disabled by the provider.",
    recommendation: "Check the provider dashboard for the reason. Re-enable the account or contact support.",
    evaluate: (ctx) => ctx.accountStatus === "disabled",
  },
  {
    id: "inbox-rate-critical",
    severity: "critical",
    title: "Critical Inbox Rate",
    description: "Inbox placement rate has dropped below 50%. Most emails are landing in spam.",
    recommendation: "Pause all campaigns immediately. Reduce daily volume to minimum and let the mailbox recover for 5-7 days.",
    evaluate: (ctx) => ctx.inboxRate !== null && ctx.inboxRate !== undefined && ctx.inboxRate < 0.5,
  },

  // ── Warning ───────────────────────────────────────────────────────
  {
    id: "inbox-rate-low",
    severity: "warning",
    title: "Low Inbox Rate",
    description: "Inbox placement rate is below 80%. Deliverability is degrading.",
    recommendation: "Review email content for spam triggers. Consider reducing daily send volume by 30-50%.",
    evaluate: (ctx) =>
      ctx.inboxRate !== null && ctx.inboxRate !== undefined && ctx.inboxRate >= 0.5 && ctx.inboxRate < 0.8,
  },
  {
    id: "warmup-too-young",
    severity: "warning",
    title: "Warmup Still in Progress",
    description: "This mailbox has been warming up for less than 14 days. Sending campaigns too early can damage reputation.",
    recommendation: "Wait until warmup reaches at least 14 days before starting cold outreach campaigns.",
    evaluate: (ctx) => ctx.warmupAgeDays !== null && ctx.warmupAgeDays !== undefined && ctx.warmupAgeDays < 14,
  },
  {
    id: "spam-rate-high",
    severity: "warning",
    title: "High Spam Rate",
    description: "More than 15% of emails are landing in spam folders.",
    recommendation: "Check SPF/DKIM/DMARC configuration. Review email content and reduce sending volume.",
    evaluate: (ctx) => ctx.spamRate !== null && ctx.spamRate !== undefined && ctx.spamRate > 0.15,
  },
  {
    id: "warmup-score-low",
    severity: "warning",
    title: "Low Warmup Reputation Score",
    description: "The provider's sender reputation score is below 50, indicating poor mailbox health.",
    recommendation: "Reduce daily limits and remove this mailbox from active campaigns until the score recovers above 60.",
    evaluate: (ctx) => ctx.warmupScore !== null && ctx.warmupScore !== undefined && ctx.warmupScore < 50,
  },
  {
    id: "degraded-prolonged",
    severity: "warning",
    title: "Prolonged Degradation",
    description: "This mailbox has been degraded for more than 7 days without recovery.",
    recommendation: "Consider suspending this mailbox and rotating to a backup. Investigate DNS records and provider reputation.",
    evaluate: (ctx) => ctx.degradedDays !== null && ctx.degradedDays !== undefined && ctx.degradedDays > 7,
  },

  // ── Info ───────────────────────────────────────────────────────────
  {
    id: "low-volume",
    severity: "info",
    title: "Low Send Volume",
    description: "This mailbox has sent fewer than 10 emails in the evaluation period. Health metrics may not be reliable.",
    recommendation: "No action needed — continue warmup. Metrics will stabilize as more data is collected.",
    evaluate: (ctx) => ctx.sent < 10,
  },
  {
    id: "daily-limit-low",
    severity: "info",
    title: "Low Daily Send Limit",
    description: "The provider's daily send limit is below 20 emails, which may limit campaign throughput.",
    recommendation: "The limit will increase automatically during warmup. No manual action needed.",
    evaluate: (ctx) => ctx.dailyLimit !== null && ctx.dailyLimit !== undefined && ctx.dailyLimit < 20,
  },
] as const;
