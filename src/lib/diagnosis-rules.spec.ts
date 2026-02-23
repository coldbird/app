import { describe, it, expect } from "@jest/globals";
import { DIAGNOSIS_RULES, type DiagnosisContext } from "@/lib/diagnosis-rules";

const baseCtx: DiagnosisContext = {
  inboxRate: 0.95,
  spamRate: 0.05,
  healthScore: 90,
  warmupScore: 80,
  dailyLimit: 50,
  accountStatus: "active",
  warmupAgeDays: 30,
  sent: 100,
  degradedDays: 0,
};

function findRule(id: string) {
  const rule = DIAGNOSIS_RULES.find((r) => r.id === id);
  if (!rule) throw new Error(`Rule "${id}" not found`);
  return rule;
}

describe("DIAGNOSIS_RULES", () => {
  it("contains exactly 10 rules", () => {
    expect(DIAGNOSIS_RULES).toHaveLength(10);
  });

  // ── account-banned ────────────────────────────────────────────────
  describe("account-banned", () => {
    const rule = findRule("account-banned");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("critical");
      expect(rule.title).toBe("Account Banned by Provider");
    });

    it("triggers when accountStatus is banned", () => {
      expect(rule.evaluate({ ...baseCtx, accountStatus: "banned" })).toBe(true);
    });

    it("does not trigger for a healthy context", () => {
      expect(rule.evaluate(baseCtx)).toBe(false);
    });
  });

  // ── account-disabled ──────────────────────────────────────────────
  describe("account-disabled", () => {
    const rule = findRule("account-disabled");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("critical");
      expect(rule.title).toBe("Account Disabled");
    });

    it("triggers when accountStatus is disabled", () => {
      expect(rule.evaluate({ ...baseCtx, accountStatus: "disabled" })).toBe(true);
    });

    it("does not trigger for active status", () => {
      expect(rule.evaluate(baseCtx)).toBe(false);
    });
  });

  // ── inbox-rate-critical ───────────────────────────────────────────
  describe("inbox-rate-critical", () => {
    const rule = findRule("inbox-rate-critical");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("critical");
      expect(rule.title).toBe("Critical Inbox Rate");
    });

    it("triggers when inboxRate < 0.5", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: 0.3 })).toBe(true);
    });

    it("does not trigger when inboxRate >= 0.5", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: 0.5 })).toBe(false);
    });

    it("does not trigger when inboxRate is null", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: null })).toBe(false);
    });
  });

  // ── inbox-rate-low ────────────────────────────────────────────────
  describe("inbox-rate-low", () => {
    const rule = findRule("inbox-rate-low");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("warning");
      expect(rule.title).toBe("Low Inbox Rate");
    });

    it("triggers when inboxRate is between 0.5 and 0.8", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: 0.6 })).toBe(true);
    });

    it("does not trigger when inboxRate >= 0.8", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: 0.85 })).toBe(false);
    });

    it("does not trigger when inboxRate < 0.5 (handled by critical rule)", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: 0.3 })).toBe(false);
    });

    it("does not trigger when inboxRate is null", () => {
      expect(rule.evaluate({ ...baseCtx, inboxRate: null })).toBe(false);
    });
  });

  // ── warmup-too-young ──────────────────────────────────────────────
  describe("warmup-too-young", () => {
    const rule = findRule("warmup-too-young");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("warning");
      expect(rule.title).toBe("Warmup Still in Progress");
    });

    it("triggers when warmupAgeDays < 14", () => {
      expect(rule.evaluate({ ...baseCtx, warmupAgeDays: 7 })).toBe(true);
    });

    it("does not trigger when warmupAgeDays >= 14", () => {
      expect(rule.evaluate({ ...baseCtx, warmupAgeDays: 14 })).toBe(false);
    });

    it("does not trigger when warmupAgeDays is null", () => {
      expect(rule.evaluate({ ...baseCtx, warmupAgeDays: null })).toBe(false);
    });
  });

  // ── spam-rate-high ────────────────────────────────────────────────
  describe("spam-rate-high", () => {
    const rule = findRule("spam-rate-high");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("warning");
      expect(rule.title).toBe("High Spam Rate");
    });

    it("triggers when spamRate > 0.15", () => {
      expect(rule.evaluate({ ...baseCtx, spamRate: 0.25 })).toBe(true);
    });

    it("does not trigger when spamRate <= 0.15", () => {
      expect(rule.evaluate({ ...baseCtx, spamRate: 0.1 })).toBe(false);
    });

    it("does not trigger when spamRate is null", () => {
      expect(rule.evaluate({ ...baseCtx, spamRate: null })).toBe(false);
    });
  });

  // ── warmup-score-low ──────────────────────────────────────────────
  describe("warmup-score-low", () => {
    const rule = findRule("warmup-score-low");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("warning");
      expect(rule.title).toBe("Low Warmup Reputation Score");
    });

    it("triggers when warmupScore < 50", () => {
      expect(rule.evaluate({ ...baseCtx, warmupScore: 30 })).toBe(true);
    });

    it("does not trigger when warmupScore >= 50", () => {
      expect(rule.evaluate({ ...baseCtx, warmupScore: 60 })).toBe(false);
    });

    it("does not trigger when warmupScore is null", () => {
      expect(rule.evaluate({ ...baseCtx, warmupScore: null })).toBe(false);
    });
  });

  // ── degraded-prolonged ────────────────────────────────────────────
  describe("degraded-prolonged", () => {
    const rule = findRule("degraded-prolonged");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("warning");
      expect(rule.title).toBe("Prolonged Degradation");
    });

    it("triggers when degradedDays > 7", () => {
      expect(rule.evaluate({ ...baseCtx, degradedDays: 10 })).toBe(true);
    });

    it("does not trigger when degradedDays <= 7", () => {
      expect(rule.evaluate({ ...baseCtx, degradedDays: 5 })).toBe(false);
    });

    it("does not trigger when degradedDays is null", () => {
      expect(rule.evaluate({ ...baseCtx, degradedDays: null })).toBe(false);
    });
  });

  // ── low-volume ────────────────────────────────────────────────────
  describe("low-volume", () => {
    const rule = findRule("low-volume");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("info");
      expect(rule.title).toBe("Low Send Volume");
    });

    it("triggers when sent < 10", () => {
      expect(rule.evaluate({ ...baseCtx, sent: 3 })).toBe(true);
    });

    it("does not trigger when sent >= 10", () => {
      expect(rule.evaluate({ ...baseCtx, sent: 50 })).toBe(false);
    });
  });

  // ── daily-limit-low ───────────────────────────────────────────────
  describe("daily-limit-low", () => {
    const rule = findRule("daily-limit-low");

    it("has correct metadata", () => {
      expect(rule.severity).toBe("info");
      expect(rule.title).toBe("Low Daily Send Limit");
    });

    it("triggers when dailyLimit < 20", () => {
      expect(rule.evaluate({ ...baseCtx, dailyLimit: 10 })).toBe(true);
    });

    it("does not trigger when dailyLimit >= 20", () => {
      expect(rule.evaluate({ ...baseCtx, dailyLimit: 25 })).toBe(false);
    });

    it("does not trigger when dailyLimit is null", () => {
      expect(rule.evaluate({ ...baseCtx, dailyLimit: null })).toBe(false);
    });
  });
});
