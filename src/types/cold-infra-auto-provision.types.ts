import type { ColdInfraStatus } from "@/prisma/enums";

export type ColdInfraAutoProvisionMessage = {
  readonly domainId: string;
  readonly domainName: string;
  readonly enqueuedAt: string; // ISO-8601
};

// ─── API request types ────────────────────────────────────────────────────────

export type AdvanceProvisionRequest = {
  readonly domainId: string;
};

export type AdvanceProvisionResponse = {
  readonly status: ColdInfraStatus;
  readonly errorMessage: string | null;
  /** Populated only when status === "COMPLETED" */
  readonly pendingMailboxIds: string[];
};

export type ProvisionMailboxRequest = {
  readonly mailboxId: string;
};

export type ProvisionMailboxResponse =
  | { readonly ok: true }
  | { readonly ok: false; readonly error: string };

export type DispatchProvisionResponse = {
  readonly enqueued: number;
  readonly domains: string[];
};
