import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { z } from "zod";
import { processConnectionResult } from "@/services/mailbox-connect.service";

// Each callback persists a single mailbox result — quick DB write, 60s is plenty.
export const maxDuration = 60;

const resultBodySchema = z.object({
  mailboxId: z.string().min(1),
  smtpOk: z.boolean(),
  imapOk: z.boolean(),
  errorMessage: z.string().optional(),
});

export async function POST(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const expectedToken = process.env.CRON_SECRET;

  if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const parsed = resultBodySchema.safeParse(await request.json());
  if (!parsed.success) {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const { mailboxId, smtpOk, imapOk, errorMessage } = parsed.data;

  try {
    await processConnectionResult(mailboxId, smtpOk, imapOk, errorMessage);
    return NextResponse.json({ success: true });
  } catch (err) {
    Sentry.captureException(err);
    throw err;
  }
}
