import type { MailboxDiagnosis, DiagnosisItem } from "@/types/health.types";
import type { DiagnosisContext } from "@/lib/diagnosis-rules";
import { DIAGNOSIS_RULES } from "@/lib/diagnosis-rules";
import { findDegradedMailboxesForDiagnosis } from "@/repositories/health-diagnosis.repository";

// ─── Diagnosis Engine ───────────────────────────────────────────────────
// Evaluates config-driven rules against degraded mailboxes.

export async function diagnoseDegradedMailboxes(
  userId: string,
): Promise<readonly MailboxDiagnosis[]> {
  const mailboxes = await findDegradedMailboxesForDiagnosis(userId);

  return mailboxes.map((mb) => {
    const ctx = buildContext(mb);
    const diagnoses = evaluateRules(ctx);

    return {
      mailboxId: mb.id,
      emailAddress: mb.emailAddress,
      domainName: mb.domain.name,
      healthScore: mb.healthScore,
      diagnoses,
    };
  });
}

// ─── Context Builder ────────────────────────────────────────────────────

interface RawMailboxData {
  readonly healthScore: number | null;
  readonly degradedAt: Date | null;
  readonly latestSnapshot: {
    readonly inboxRate: number;
    readonly spamRate: number;
    readonly sent: number;
    readonly warmupScore: number | null;
    readonly dailyLimit: number | null;
    readonly accountStatus: string | null;
  } | null;
  readonly warmupStartedAt: Date | null;
}

function buildContext(mb: RawMailboxData): DiagnosisContext {
  const snapshot = mb.latestSnapshot;
  const warmupAgeDays = mb.warmupStartedAt
    ? Math.floor((Date.now() - mb.warmupStartedAt.getTime()) / 86_400_000)
    : null;
  const degradedDays = mb.degradedAt
    ? Math.floor((Date.now() - mb.degradedAt.getTime()) / 86_400_000)
    : null;

  return {
    inboxRate: snapshot?.inboxRate ?? null,
    spamRate: snapshot?.spamRate ?? null,
    healthScore: mb.healthScore,
    warmupScore: snapshot?.warmupScore ?? null,
    dailyLimit: snapshot?.dailyLimit ?? null,
    accountStatus: snapshot?.accountStatus ?? null,
    warmupAgeDays,
    sent: snapshot?.sent ?? 0,
    degradedDays,
  };
}

// ─── Rule Evaluator ─────────────────────────────────────────────────────

function evaluateRules(ctx: DiagnosisContext): DiagnosisItem[] {
  return DIAGNOSIS_RULES
    .filter((rule) => rule.evaluate(ctx))
    .map((rule) => ({
      ruleId: rule.id,
      severity: rule.severity,
      title: rule.title,
      description: rule.description,
      recommendation: rule.recommendation,
    }));
}
