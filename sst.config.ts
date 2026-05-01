// eslint-disable-next-line @typescript-eslint/triple-slash-reference
/// <reference path="./.sst/platform/config.d.ts" />

export default $config({
  app(input) {
    return {
      name: "coldbirds-app",
      removal: input?.stage === "production" ? "retain" : "remove",
      protect: ["production"].includes(input?.stage),
      home: "aws",
    };
  },
  async run() {
    const APP_URL = process.env.AUTH_URL ?? "https://app.coldbirds.com";

    // ── Mailbox Connection Check Queue ──────────────────────────────────────
    // Created first so its URL can be passed to the Next.js server environment.
    const mailboxConnectDlq = new sst.aws.Queue("MailboxConnectCheckDlq");

    const mailboxConnectQueue = new sst.aws.Queue("MailboxConnectCheckQueue", {
      // Must be >= consumer Lambda timeout (2 min). AWS recommends 6x for safety
      // so retries don't fire while the Lambda is still working on the message.
      visibilityTimeout: "12 minutes",
      dlq: {
        queue: mailboxConnectDlq.arn,
        retry: 3,
      },
    });

    const app = new sst.aws.Nextjs("coldbirds-app", {
      domain: {
        name: "app.coldbirds.com",
        dns: false,
        cert: "arn:aws:acm:us-east-1:178795222962:certificate/6f0194bf-4a4f-46de-b07d-4ceb6644e55b",
      },
    });

    if (app.nodes.server) {
      new aws.iam.RolePolicy("S3UploadPolicy", {
        role: app.nodes.server.nodes.role.name,
        policy: JSON.stringify({
          Version: "2012-10-17",
          Statement: [
            {
              Effect: "Allow",
              Action: ["s3:PutObject", "s3:GetObject"],
              Resource: "arn:aws:s3:::cold-birds/*",
            },
          ],
        }),
      });

      // Grant the Next.js server permission to send messages to the queue
      new aws.iam.RolePolicy("SQSMailboxConnectSendPolicy", {
        role: app.nodes.server.nodes.role.name,
        policy: mailboxConnectQueue.arn.apply((arn) =>
          JSON.stringify({
            Version: "2012-10-17",
            Statement: [
              {
                Effect: "Allow",
                Action: ["sqs:SendMessage"],
                Resource: arn,
              },
            ],
          }),
        ),
      });
    }

    // ── Scheduled Cron Jobs (EventBridge → Lambda → HTTP) ──────────────────
    // EventBridge cron format: cron(minutes hours day-of-month month day-of-week year)
    // ? = wildcard placeholder required when either day-of-month or day-of-week is set.

    const cronEnv = {
      APP_URL,
      CRON_SECRET: process.env.CRON_SECRET ?? "",
    };

    // Health Check — every 6 hours
    new sst.aws.Cron("HealthCheckCron", {
      schedule: "cron(0 */6 * * ? *)",
      job: {
        handler: "src/cron/health-check.handler",
        timeout: "5 minutes",
        environment: cronEnv,
      },
    });

    // Daily Health Summary — every day at 1:00 AM UTC
    new sst.aws.Cron("HealthSummaryCron", {
      schedule: "cron(0 1 * * ? *)",
      job: {
        handler: "src/cron/health-summary.handler",
        timeout: "3 minutes",
        environment: cronEnv,
      },
    });

    // Spam Test Dispatch — daily at 8:00 AM UTC (sends emails to seed mailboxes)
    new sst.aws.Cron("SpamTestDispatchCron", {
      schedule: "cron(0 8 * * ? *)",
      job: {
        handler: "src/cron/spam-test.handler",
        timeout: "5 minutes",
        environment: cronEnv,
      },
    });

    // Spam Test Collect — daily at 8:05 AM UTC (fetches placement results for dispatched tests)
    new sst.aws.Cron("SpamTestCollectCron", {
      schedule: "cron(5 8 * * ? *)",
      job: {
        handler: "src/cron/spam-test-collect.handler",
        timeout: "5 minutes",
        environment: cronEnv,
      },
    });

    // Billing Run — daily at midnight UTC (generates monthly bills on each user's cycle day)
    new sst.aws.Cron("BillingRunCron", {
      schedule: "cron(0 0 * * ? *)",
      job: {
        handler: "src/cron/billing-run.handler",
        timeout: "5 minutes",
        environment: cronEnv,
      },
    });

    // ── Mailbox Connection Check (SQS fan-out) ──────────────────────────────
    // Twice-daily dispatch (6 AM and 6 PM UTC):
    //   dispatch Lambda → Next.js API → SQS (batched, 10 msg/batch) → consumer Lambda
    //   → Next.js result API → DB. Partial batch failures are reported so SQS only
    //   redelivers the specific failed messages, not the whole batch.

    mailboxConnectQueue.subscribe(
      {
        handler: "src/cron/mailbox-connect-check.handler",
        timeout: "2 minutes",
        environment: {
          APP_URL,
          CRON_SECRET: process.env.CRON_SECRET ?? "",
        },
      },
      {
        batch: {
          size: 10,
          partialResponses: true,
        },
      },
    );

    // Twice-daily dispatch cron (6 AM and 6 PM UTC)
    new sst.aws.Cron("MailboxConnectCheckCron", {
      schedule: "cron(0 6,18 * * ? *)",
      job: {
        handler: "src/cron/mailbox-connect-check-dispatch.handler",
        timeout: "5 minutes",
        environment: cronEnv,
      },
    });

    return {
      url: app.url,
      mailboxConnectQueueUrl: mailboxConnectQueue.url,
    };
  },
});
