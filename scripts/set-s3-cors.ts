/**
 * One-time script to set CORS on the S3 bucket.
 * Run with: npx tsx scripts/set-s3-cors.ts
 */
import "dotenv/config";
import { S3Client, PutBucketCorsCommand } from "@aws-sdk/client-s3";

const s3 = new S3Client({
  region: "ap-south-1",
});

async function main() {
  await s3.send(
    new PutBucketCorsCommand({
      Bucket: process.env.AWS_S3_BUCKET!,
      CORSConfiguration: {
        CORSRules: [
          {
            AllowedHeaders: ["*"],
            AllowedMethods: ["PUT", "POST", "GET"],
            AllowedOrigins: ["http://localhost:3000", "https://*.elitale.com", "https://*.coldbirds.com", "https://app.coldbirds.com"],
            ExposeHeaders: ["ETag", "Access-Control-Allow-Origin"],
            MaxAgeSeconds: 3600,
          },
        ],
      },
    }),
  );

  console.log("✅ CORS policy applied to bucket:", process.env.AWS_S3_BUCKET);
}

main().catch(console.error);
