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

    return {
      url: app.url,
    };
  },
});
