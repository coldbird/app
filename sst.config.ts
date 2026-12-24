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
    // ── Production pre-flight: fail loudly at deploy time rather than silently ──
    // deploying with empty secrets that produce cryptic runtime errors (e.g.
    // Azure RBAC returns HTTP 400 when AZURE_SMTP_ENTRA_OBJECT_ID is "").
    if ($app.stage === "production") {
      const requiredVars = [
        "AUTH_SECRET",
        "DATABASE_URL",
        "AZURE_CLIENT_ID",
        "AZURE_CLIENT_SECRET",
        "AZURE_SUBSCRIPTION_ID",
        "AZURE_TENANT_ID",
        "AZURE_SMTP_ENTRA_OBJECT_ID",
        "CRON_SECRET",
        "AUTHENTIK_ISSUER",
        "AUTHENTIK_CLIENT_ID",
        "AUTHENTIK_CLIENT_SECRET",
      ] as const;
      const missing = requiredVars.filter((v) => !process.env[v]);
      if (missing.length > 0) {
        throw new Error(
          `Production deploy blocked — missing required env vars: ${missing.join(", ")}`
        );
      }
    }

    const APP_URL = process.env.AUTH_URL ?? "https://infra.coldbirds.com";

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

    // ── Cold Infra Auto-Provision Queue ─────────────────────────────────────
    // Visibility timeout must be >= Lambda timeout (10 min).
    // Primary retry mechanism is the 15-min dispatch cron, so DLQ retry is low.
    const coldInfraAutoProvisionDlq = new sst.aws.Queue("ColdInfraAutoProvisionDlq");

    const coldInfraAutoProvisionQueue = new sst.aws.Queue("ColdInfraAutoProvisionQueue", {
      visibilityTimeout: "12 minutes",
      dlq: {
        queue: coldInfraAutoProvisionDlq.arn,
        retry: 3,
      },
    });

    const app = new sst.aws.Nextjs("coldbirds-app", {
      domain: {
        name: "infra.coldbirds.com",
        dns: false,
        cert: "arn:aws:acm:us-east-1:291461994273:certificate/82f7faec-024f-4d03-8bc8-bd4fbd10de81",
      },
      environment: {
        // ── Auth ────────────────────────────────────────────────────────────
        AUTH_SECRET: process.env.AUTH_SECRET ?? "",
        AUTH_RESEND_KEY: process.env.AUTH_RESEND_KEY ?? "",
        PHONE_VERIFICATION_ENABLED: process.env.PHONE_VERIFICATION_ENABLED ?? "",
        AUTHENTIK_ISSUER: process.env.AUTHENTIK_ISSUER ?? "",
        AUTHENTIK_CLIENT_ID: process.env.AUTHENTIK_CLIENT_ID ?? "",
        AUTHENTIK_CLIENT_SECRET: process.env.AUTHENTIK_CLIENT_SECRET ?? "",
        AUTHENTIK_ENROLLMENT_FLOW: process.env.AUTHENTIK_ENROLLMENT_FLOW ?? "",
        AUTH_URL: APP_URL,
        AUTH_TRUST_HOST: "true",
        WEBHOOK_BASE_URL: APP_URL,
        // ── Database ────────────────────────────────────────────────────────
        DATABASE_URL: process.env.DATABASE_URL ?? "",
        // ── Cloudflare ──────────────────────────────────────────────────────
        CLOUDFLARE_API_TOKEN: process.env.CLOUDFLARE_API_TOKEN ?? "",
        CLOUDFLARE_ACCOUNT_ID: process.env.CLOUDFLARE_ACCOUNT_ID ?? "",
        // ── Azure (provisioning + M365 OAuth) ───────────────────────────────
        AZURE_CLIENT_ID: process.env.AZURE_CLIENT_ID ?? "",
        AZURE_CLIENT_SECRET: process.env.AZURE_CLIENT_SECRET ?? "",
        AZURE_SUBSCRIPTION_ID: process.env.AZURE_SUBSCRIPTION_ID ?? "",
        AZURE_TENANT_ID: process.env.AZURE_TENANT_ID ?? "",
        AZURE_LOCATION: process.env.AZURE_LOCATION ?? "eastus",
        AZURE_SMTP_ENTRA_APP_ID: process.env.AZURE_SMTP_ENTRA_APP_ID ?? "",
        AZURE_SMTP_ENTRA_CLIENT_SECRET: process.env.AZURE_SMTP_ENTRA_CLIENT_SECRET ?? "",
        AZURE_SP_OBJECT_ID: process.env.AZURE_SP_OBJECT_ID ?? "",
        AZURE_SMTP_ENTRA_OBJECT_ID: process.env.AZURE_SMTP_ENTRA_OBJECT_ID ?? "",
        AZURE_SMTP_ROLE_DEFINITION_ID: process.env.AZURE_SMTP_ROLE_DEFINITION_ID ?? "",
        // ── Stalwart mail server ─────────────────────────────────────────────
        STALWART_BASE_URL: process.env.STALWART_BASE_URL ?? "",
        STALWART_API_KEY: process.env.STALWART_API_KEY ?? "",
        // Use || (not ??) so an empty-string GitHub variable falls back to the default.
        // GitHub Actions expands unset `vars.STALWART_HOST` to ""; ?? would keep the empty string.
        STALWART_HOST: process.env.STALWART_HOST || "mail.coldbirds.com",
        // ── Resend / email ───────────────────────────────────────────────────
        RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL ?? "",
        // ── Twilio ──────────────────────────────────────────────────────────
        TWILLIO_A_SID: process.env.TWILLIO_A_SID ?? "",
        TWILLIO_AUTH_SECRET: process.env.TWILLIO_AUTH_SECRET ?? "",
        TWILLIO_PRIMARY_TOKEN: process.env.TWILLIO_PRIMARY_TOKEN ?? "",
        TWILLIO_FROM_NUMBER: process.env.TWILLIO_FROM_NUMBER ?? "",
        // ── Admin ───────────────────────────────────────────────────────────
        ADMIN_EMAIL: process.env.ADMIN_EMAIL ?? "",
        ADMIN_PASSWORD: process.env.ADMIN_PASSWORD ?? "",
        // ── S3 + SQS ────────────────────────────────────────────────────────
        AWS_S3_BUCKET: process.env.AWS_S3_BUCKET ?? "",
        MAILBOX_CHECK_QUEUE_URL: mailboxConnectQueue.url,
        COLD_INFRA_AUTO_PROVISION_QUEUE_URL: coldInfraAutoProvisionQueue.url,
        // ── Cron ────────────────────────────────────────────────────────────
        CRON_SECRET: process.env.CRON_SECRET ?? "",
        // ── Redis ───────────────────────────────────────────────────────────
        REDIS_URL: process.env.REDIS_URL ?? "",
        // ── IPInfo ──────────────────────────────────────────────────────────
        IPINFO_TOKEN: process.env.IPINFO_TOKEN ?? "",
        // ── Spam test ───────────────────────────────────────────────────────
        SPAM_TEST_API_URL: process.env.SPAM_TEST_API_URL ?? "",
        // ── Public (baked in at build + available at runtime) ───────────────
        NEXT_PUBLIC_APP_URL: APP_URL,
        NEXT_PUBLIC_AZURE_CLIENT_ID: process.env.NEXT_PUBLIC_AZURE_CLIENT_ID ?? "",
        NEXT_PUBLIC_IPINFO_TOKEN: process.env.NEXT_PUBLIC_IPINFO_TOKEN ?? "",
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
              Resource: `arn:aws:s3:::${process.env.AWS_S3_BUCKET ?? "coldbirds-infra-uploads"}/*`,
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

      // Grant the Next.js server permission to send to the cold-infra auto-provision queue
      new aws.iam.RolePolicy("SQSColdInfraAutoProvisionSendPolicy", {
        role: app.nodes.server.nodes.role.name,
        policy: coldInfraAutoProvisionQueue.arn.apply((arn) =>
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

    // ── Cold Infra Auto-Provision (SQS fan-out) ─────────────────────────────
    // Every 15 min: dispatch cron → Next.js API → SQS (1 msg/domain) → consumer Lambda
    // Consumer polls advanceProvisionStep until COMPLETED, then provisions mailboxes.

    coldInfraAutoProvisionQueue.subscribe(
      {
        handler: "src/cron/cold-infra-auto-provision.handler",
        timeout: "10 minutes",
        environment: {
          APP_URL,
          CRON_SECRET: process.env.CRON_SECRET ?? "",
        },
      },
      {
        batch: {
          size: 1,
          partialResponses: true,
        },
      },
    );

    // Every 15 minutes
    new sst.aws.Cron("ColdInfraAutoProvisionCron", {
      schedule: "cron(*/15 * * * ? *)",
      job: {
        handler: "src/cron/cold-infra-auto-provision-dispatch.handler",
        timeout: "5 minutes",
        environment: cronEnv,
      },
    });

    return {
      url: app.url,
      mailboxConnectQueueUrl: mailboxConnectQueue.url,
      coldInfraAutoProvisionQueueUrl: coldInfraAutoProvisionQueue.url,
    };
  },
});
