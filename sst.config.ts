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

    return {
      url: app.url,
    };
  },
});
