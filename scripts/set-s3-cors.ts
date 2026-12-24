/**
 * One-time script to configure the S3 bucket for public uploads.
 *
 * What it does:
 *  1. Disables Block Public Access (required so the public-read bucket policy works)
 *  2. Applies a bucket policy granting public s3:GetObject (replaces ACL-based public read)
 *  3. Applies CORS rules for browser direct PUT uploads (presigned URLs)
 *
 * Run with:
 *   AWS_S3_BUCKET=coldbirds-infra-uploads AWS_REGION=ap-south-1 npx tsx scripts/set-s3-cors.ts
 *
 * Requires AWS credentials in env (AWS_ACCESS_KEY_ID + AWS_SECRET_ACCESS_KEY)
 * or an IAM role with s3:PutBucketCORS, s3:PutBucketPublicAccessBlock,
 * s3:PutBucketPolicy permissions.
 */
import "dotenv/config";
import {
  S3Client,
  PutBucketCorsCommand,
  PutBucketPolicyCommand,
  PutPublicAccessBlockCommand,
} from "@aws-sdk/client-s3";

const BUCKET = process.env.AWS_S3_BUCKET!;
const REGION = process.env.AWS_DEFAULT_REGION ?? "ap-south-1";

if (!BUCKET) {
  console.error("❌ AWS_S3_BUCKET env var is required");
  process.exit(1);
}

const s3 = new S3Client({ region: REGION });

async function main() {
  // Step 1 — Disable Block Public Access so the bucket policy can grant public read
  await s3.send(
    new PutPublicAccessBlockCommand({
      Bucket: BUCKET,
      PublicAccessBlockConfiguration: {
        BlockPublicAcls: false,
        IgnorePublicAcls: false,
        BlockPublicPolicy: false,
        RestrictPublicBuckets: false,
      },
    }),
  );
  console.log("✅ Block Public Access disabled");

  // Step 2 — Apply bucket policy granting public s3:GetObject
  // (replaces ACL: 'public-read' which is blocked by AWS defaults)
  await s3.send(
    new PutBucketPolicyCommand({
      Bucket: BUCKET,
      Policy: JSON.stringify({
        Version: "2012-10-17",
        Statement: [
          {
            Sid: "PublicReadGetObject",
            Effect: "Allow",
            Principal: "*",
            Action: "s3:GetObject",
            Resource: `arn:aws:s3:::${BUCKET}/*`,
          },
        ],
      }),
    }),
  );
  console.log("✅ Public-read bucket policy applied");

  // Step 3 — Apply CORS rules for browser direct PUT uploads
  await s3.send(
    new PutBucketCorsCommand({
      Bucket: BUCKET,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedHeaders: ["*"],
            AllowedMethods: ["PUT", "POST", "GET"],
            AllowedOrigins: [
              "http://localhost:3000",
              "https://*.elitale.com",
              "https://*.coldbirds.com",
              "https://app.coldbirds.com",
            "https://infra.coldbirds.com",
            ],
            ExposeHeaders: ["ETag", "Access-Control-Allow-Origin"],
            MaxAgeSeconds: 3600,
          },
        ],
      },
    }),
  );
  console.log("✅ CORS policy applied to bucket:", BUCKET);
  console.log("\n🎉 Bucket configuration complete. Presigned URL uploads should now work.");
}

main().catch(console.error);
