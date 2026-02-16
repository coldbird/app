import type { ActionResult } from "@/types";
import { getProvider } from "@/services/sequencer-providers";
import { findActiveMailboxesWithSequencer } from "@/repositories/health-check.repository";
import {
  updateMailboxHealthFields,
  findDegradedMailboxes,
} from "@/repositories/health.repository";
import { updateMailboxStatus } from "@/repositories/mailbox.repository";

// ─── Suspend ────────────────────────────────────────────────────────────

export async function suspendMailbox(mailboxId: string): Promise<ActionResult> {
  try {
    await updateMailboxStatus(mailboxId, "SUSPENDED");

    // Pause warmup on provider
    const mailboxes = await findActiveMailboxesWithSequencer();
    const mb = mailboxes.find((m) => m.id === mailboxId);
    if (mb) {
      const seq = mb.sequencerMailboxes[0]?.sequencer;
      if (seq) {
        const provider = getProvider(seq.type);
        const providerAccountId =
          mb.sequencerMailboxes[0]?.providerAccountId ?? mb.emailAddress;
        await provider.pauseWarmup(seq.apiKey, providerAccountId);
      }
    }

    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to suspend mailbox.";
    return { success: false, error: message };
  }
}

// ─── Recover ────────────────────────────────────────────────────────────

export async function recoverMailbox(mailboxId: string): Promise<ActionResult> {
  try {
    await updateMailboxHealthFields(mailboxId, {
      healthScore: 0,
      isDegraded: false,
      lastHealthCheck: new Date(),
      degradedAt: null,
    });
    await updateMailboxStatus(mailboxId, "ACTIVE");
    return { success: true };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to recover mailbox.";
    return { success: false, error: message };
  }
}

// ─── Suspend Domain ─────────────────────────────────────────────────────

export async function suspendDomain(
  domainId: string,
): Promise<ActionResult<{ count: number }>> {
  try {
    const degraded = await findDegradedMailboxes();
    const domainMailboxes = degraded.filter((m) => m.domainId === domainId);

    let suspended = 0;
    for (const mb of domainMailboxes) {
      const result = await suspendMailbox(mb.id);
      if (result.success) suspended++;
    }

    return { success: true, data: { count: suspended } };
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to suspend domain.";
    return { success: false, error: message };
  }
}

// ─── Customer Suspend (user-scoped) ─────────────────────────────────────

export async function customerSuspendMailbox(
  mailboxId: string,
  userId: string,
): Promise<ActionResult> {
  const { findMailboxById } = await import("@/repositories/mailbox.repository");
  const mailbox = await findMailboxById(mailboxId, userId);
  if (!mailbox) return { success: false, error: "Mailbox not found." };
  return suspendMailbox(mailboxId);
}
