import { NextResponse } from "next/server";
import * as Sentry from "@sentry/nextjs";
import { SQSClient, SendMessageCommand } from "@aws-sdk/client-sqs";
import {
  findDomainsEligibleForAutoProvision,
  createColdInfraProvision,
} from "@/repositories/cold-infra.repository";
import type {
  ColdInfraAutoProvisionMessage,
  DispatchProvisionResponse,
} from "@/types/cold-infra-auto-provision.types";

export const maxDuration = 300;

export async function POST(request: Request): Promise<NextResponse> {
  const authHeader = request.headers.get("authorization");
  const expectedToken = process.env.CRON_SECRET;
  if (!expectedToken || authHeader !== `Bearer ${expectedToken}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const queueUrl = process.env.COLD_INFRA_AUTO_PROVISION_QUEUE_URL;
  if (!queueUrl) {
    return NextResponse.json(
      { error: "COLD_INFRA_AUTO_PROVISION_QUEUE_URL is not configured." },
      { status: 500 },
    );
  }

  try {
    const domains = await findDomainsEligibleForAutoProvision();

    // Auto-create provision records for domains that don't have one yet.
    // This removes the requirement to click "Start" in the admin UI —
    // the first time a COLD_INFRA mailbox is seen the cron bootstraps the record.
    await Promise.all(
      domains
        .filter((d) => !d.hasColdInfraProvision)
        .map((d) => createColdInfraProvision(d.customerId, d.id, d.name)),
    );

    const sqsClient = new SQSClient({});
    const enqueuedAt = new Date().toISOString();

    await Promise.all(
      domains.map((domain) => {
        const msg: ColdInfraAutoProvisionMessage = {
          domainId: domain.id,
          domainName: domain.name,
          enqueuedAt,
        };
        return sqsClient.send(
          new SendMessageCommand({
            QueueUrl: queueUrl,
            MessageBody: JSON.stringify(msg satisfies ColdInfraAutoProvisionMessage),
          }),
        );
      }),
    );

    const response: DispatchProvisionResponse = {
      enqueued: domains.length,
      domains: domains.map((d) => d.name),
    };

    return NextResponse.json(response);
  } catch (err) {
    Sentry.captureException(err);
    throw err;
  }
}
