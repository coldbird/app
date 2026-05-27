import { NextResponse } from "next/server";
import { z } from "zod";
import * as Sentry from "@sentry/nextjs";
import { autoConfirmProvisionedMailbox } from "@/services/cold-infra-provision.service";
import type { ProvisionMailboxResponse } from "@/types/cold-infra-auto-provision.types";

export const maxDuration = 120;

const bodySchema = z.object({ mailboxId: z.string().min(1) });

export async function POST(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const expectedToken = process.env.CRON_SECRET;
  if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = bodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { mailboxId } = parsed.data;

  try {
    await autoConfirmProvisionedMailbox(mailboxId);
    const response: ProvisionMailboxResponse = { ok: true };
    return NextResponse.json(response);
  } catch (err) {
    Sentry.captureException(err);
    const message = err instanceof Error ? err.message : "Unknown error";
    const response: ProvisionMailboxResponse = { ok: false, error: message };
    return NextResponse.json(response, { status: 500 });
  }
}
