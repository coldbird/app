/**
 * Sequencer Validators — refine() failure for non-global without customerId
 */

import { describe, it, expect } from "@jest/globals";
import { createSequencerSchema, updateSequencerSchema, connectMailboxSchema, disconnectMailboxSchema } from "./sequencer";

describe("createSequencerSchema", () => {
  const base = { name: "Test Seq", type: "INSTANTLY" as const, apiKey: "0123456789" };

  it("passes when isGlobal is true without customerId", () => {
    const result = createSequencerSchema.safeParse({ ...base, isGlobal: true });
    expect(result.success).toBe(true);
  });

  it("passes when not global with valid customerId", () => {
    const result = createSequencerSchema.safeParse({ ...base, isGlobal: false, customerId: "cust-1" });
    expect(result.success).toBe(true);
  });

  it("fails when not global and customerId is empty", () => {
    const result = createSequencerSchema.safeParse({ ...base, isGlobal: false, customerId: "" });
    expect(result.success).toBe(false);
  });

  it("fails when not global and customerId is missing", () => {
    const result = createSequencerSchema.safeParse({ ...base, isGlobal: false });
    expect(result.success).toBe(false);
  });
});

describe("updateSequencerSchema", () => {
  it("accepts partial update", () => {
    const result = updateSequencerSchema.safeParse({ id: "seq-1", name: "Updated" });
    expect(result.success).toBe(true);
  });
});

describe("connectMailboxSchema", () => {
  it("requires both mailboxId and sequencerId", () => {
    const result = connectMailboxSchema.safeParse({ mailboxId: "m1", sequencerId: "s1" });
    expect(result.success).toBe(true);
  });
});

describe("disconnectMailboxSchema", () => {
  it("requires both mailboxId and sequencerId", () => {
    const result = disconnectMailboxSchema.safeParse({ mailboxId: "m1", sequencerId: "s1" });
    expect(result.success).toBe(true);
  });
});
