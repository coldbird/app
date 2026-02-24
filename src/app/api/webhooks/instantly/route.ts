import { type NextRequest, NextResponse } from "next/server";
import {
  findSequencerMailboxByProviderAccountId,
  updateSequencerMailboxHealth,
} from "@/repositories/sequencer.repository";

// ─── Instantly Webhook Receiver ─────────────────────────────────────────────
// Receives events from Instantly (account_error, etc.) and updates health.
// Production URL: https://app.coldbirds.com/api/webhooks/instantly

/**
 * Shape of an Instantly webhook payload (account_error event).
 * Instantly sends JSON with event_type and event_data.
 */
interface InstantlyWebhookPayload {
  event_type: string;
  event_data?: {
    email?: string;
    status?: number;
    error_type?: string;
    error_message?: string;
    timestamp?: string;
    [key: string]: unknown;
  };
  [key: string]: unknown;
}

// ─── POST Handler ───────────────────────────────────────────────────────────

export async function POST(request: NextRequest) {
  try {
    const payload = (await request.json()) as InstantlyWebhookPayload;
    const { event_type, event_data } = payload;

    console.info(`[webhook/instantly] Received event: ${event_type}`, JSON.stringify(payload).slice(0, 500));

    if (!event_type) {
      return NextResponse.json({ ok: false, error: "Missing event_type" }, { status: 400 });
    }

    switch (event_type) {
      case "account_error":
        await handleAccountError(event_data);
        break;
      // Future event types can be added here
      default:
        console.info(`[webhook/instantly] Ignoring event type: ${event_type}`);
    }

    // Always return 200 so Instantly doesn't disable the webhook
    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("[webhook/instantly] Error processing webhook:", error);
    // Still return 200 to prevent webhook from being disabled
    return NextResponse.json({ ok: true });
  }
}

// ─── Event Handlers ─────────────────────────────────────────────────────────

async function handleAccountError(
  eventData?: InstantlyWebhookPayload["event_data"],
) {
  if (!eventData?.email) {
    console.warn("[webhook/instantly] account_error: no email in event_data");
    return;
  }

  const email = eventData.email;
  const errorType = eventData.error_type ?? "unknown";
  const errorMessage =
    eventData.error_message ??
    `Account error (status: ${eventData.status ?? "unknown"})`;

  const reason = `[${errorType}] ${errorMessage}`;

  console.info(`[webhook/instantly] account_error for ${email}: ${reason}`);

  // Find the SequencerMailbox row for this email
  const link = await findSequencerMailboxByProviderAccountId(email);
  if (!link) {
    console.warn(
      `[webhook/instantly] No SequencerMailbox found for providerAccountId: ${email}`,
    );
    return;
  }

  // Mark as UNHEALTHY
  await updateSequencerMailboxHealth(link.id, "UNHEALTHY", reason);

  console.info(
    `[webhook/instantly] Marked SequencerMailbox ${link.id} (${email}) as UNHEALTHY: ${reason}`,
  );
}

// ─── GET Handler (health check / verification) ─────────────────────────────

export async function GET() {
  return NextResponse.json({
    status: "ok",
    provider: "instantly",
    timestamp: new Date().toISOString(),
  });
}
