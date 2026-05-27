import { NextResponse } from "next/server";
import { z } from "zod";
import * as Sentry from "@sentry/nextjs";
import { advanceProvisionStep } from "@/services/cold-infra-provision.service";
import { findPendingColdInfraMailboxIdsByDomain } from "@/repositories/cold-infra.repository";
import type { AdvanceProvisionResponse } from "@/types/cold-infra-auto-provision.types";

export const maxDuration = 120;

const bodySchema = z.object({ domainId: z.string().min(1) });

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

  const { domainId } = parsed.data;

  try {
    const provision = await advanceProvisionStep(domainId);

    const pendingMailboxIds =
      provision.status === "COMPLETED"
        ? await findPendingColdInfraMailboxIdsByDomain(domainId)
        : [];

    const response: AdvanceProvisionResponse = {
      status: provision.status,
      errorMessage: provision.errorMessage ?? null,
      pendingMailboxIds,
    };

    return NextResponse.json(response);
  } catch (err) {
    Sentry.captureException(err);
    throw err;
  }
}
