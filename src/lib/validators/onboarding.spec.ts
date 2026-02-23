/**
 * Onboarding Validators — refine() failure paths for "other" selections
 */

import { describe, it, expect } from "@jest/globals";
import {
  biggestPainPointSchema,
  mailboxCountSchema,
  currentToolsSchema,
  targetSectorsSchema,
  teamSizeSchema,
  experienceDurationSchema,
  expectedReplyRateSchema,
  referralSourceSchema,
  monthlyBudgetSchema,
  goalsSchema,
} from "./onboarding";

describe("biggestPainPointSchema", () => {
  it("passes with non-other value", () => {
    const result = biggestPainPointSchema.safeParse({ painPoint: "deliverability" });
    expect(result.success).toBe(true);
  });

  it("fails when 'other' selected without otherText", () => {
    const result = biggestPainPointSchema.safeParse({ painPoint: "other" });
    expect(result.success).toBe(false);
  });

  it("fails when 'other' selected with too-short otherText", () => {
    const result = biggestPainPointSchema.safeParse({ painPoint: "other", otherText: "a" });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' selected with valid otherText", () => {
    const result = biggestPainPointSchema.safeParse({ painPoint: "other", otherText: "my issue" });
    expect(result.success).toBe(true);
  });
});

describe("mailboxCountSchema", () => {
  it("fails when 'other' selected without otherText", () => {
    const result = mailboxCountSchema.safeParse({ count: "other" });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with valid otherText", () => {
    const result = mailboxCountSchema.safeParse({ count: "other", otherText: "5" });
    expect(result.success).toBe(true);
  });
});

describe("currentToolsSchema", () => {
  it("fails when 'other' in tools without otherText", () => {
    const result = currentToolsSchema.safeParse({ tools: ["other"] });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' in tools with valid otherText", () => {
    const result = currentToolsSchema.safeParse({ tools: ["other"], otherText: "MyTool" });
    expect(result.success).toBe(true);
  });

  it("passes when no 'other' in tools", () => {
    const result = currentToolsSchema.safeParse({ tools: ["instantly"] });
    expect(result.success).toBe(true);
  });
});

describe("targetSectorsSchema", () => {
  it("fails when 'other' in sectors without otherText", () => {
    const result = targetSectorsSchema.safeParse({ sectors: ["other"] });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with valid otherText", () => {
    const result = targetSectorsSchema.safeParse({ sectors: ["other"], otherText: "Fintech" });
    expect(result.success).toBe(true);
  });
});

describe("teamSizeSchema", () => {
  it("fails when 'other' without otherText", () => {
    const result = teamSizeSchema.safeParse({ size: "other" });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with valid otherText", () => {
    const result = teamSizeSchema.safeParse({ size: "other", otherText: "7" });
    expect(result.success).toBe(true);
  });
});

describe("experienceDurationSchema", () => {
  it("fails when 'other' without otherText", () => {
    const result = experienceDurationSchema.safeParse({ duration: "other" });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with adequate otherText", () => {
    const result = experienceDurationSchema.safeParse({ duration: "other", otherText: "5y" });
    expect(result.success).toBe(true);
  });
});

describe("expectedReplyRateSchema", () => {
  it("fails when 'other' in rates without otherText", () => {
    const result = expectedReplyRateSchema.safeParse({ rates: ["other"] });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' in rates with otherText", () => {
    const result = expectedReplyRateSchema.safeParse({ rates: ["other"], otherText: "15%" });
    expect(result.success).toBe(true);
  });
});

describe("referralSourceSchema", () => {
  it("fails when 'other' in sources without otherText", () => {
    const result = referralSourceSchema.safeParse({ sources: ["other"] });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with valid otherText", () => {
    const result = referralSourceSchema.safeParse({ sources: ["other"], otherText: "Twitter" });
    expect(result.success).toBe(true);
  });
});

describe("monthlyBudgetSchema", () => {
  it("fails when 'other' without otherText", () => {
    const result = monthlyBudgetSchema.safeParse({ budget: "other" });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with valid otherText", () => {
    const result = monthlyBudgetSchema.safeParse({ budget: "other", otherText: "$500" });
    expect(result.success).toBe(true);
  });
});

describe("goalsSchema", () => {
  it("fails when 'other' in goals without otherText", () => {
    const result = goalsSchema.safeParse({ goals: ["other"] });
    expect(result.success).toBe(false);
  });

  it("passes when 'other' with valid otherText", () => {
    const result = goalsSchema.safeParse({ goals: ["other"], otherText: "Custom goal" });
    expect(result.success).toBe(true);
  });

  it("passes with notes field", () => {
    const result = goalsSchema.safeParse({ goals: ["scale"], notes: "Additional info" });
    expect(result.success).toBe(true);
  });
});
