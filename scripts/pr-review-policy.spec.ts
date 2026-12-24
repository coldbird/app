import { describe, it, expect } from "@jest/globals";

// eslint-disable-next-line @typescript-eslint/no-require-imports
const { evaluateFiles, MAX_FILES } = require("./pr-review-policy.cjs") as {
  evaluateFiles: (files: ChangedFile[]) => string[];
  MAX_FILES: number;
};

interface ChangedFile {
  filename: string;
  status?: string;
  patch?: string;
}

const file = (filename: string, patch = "@@ -1 +1 @@\n+const a = 1;", status = "modified"): ChangedFile => ({
  filename,
  patch,
  status,
});

describe("evaluateFiles", () => {
  it("should accept ordinary source changes", () => {
    expect(evaluateFiles([file("src/lib/a.ts"), file("src/lib/a.spec.ts")])).toEqual([]);
  });

  it.each([
    ".github/workflows/cd.yml",
    ".github/workflows/pr-review.yml",
    ".github/CODEOWNERS",
    ".env",
    ".env.production",
    "sst.config.ts",
  ])("should require a human for %s", (filename) => {
    const reasons = evaluateFiles([file(filename)]);
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toContain(filename);
  });

  it("should not flag a file that merely contains env in its name", () => {
    expect(evaluateFiles([file("src/lib/env-check.ts")])).toEqual([]);
  });

  it.each([
    ["an AWS access key", "+const k = 'AKIAABCDEFGHIJKLMNOP';"],
    ["a GitHub token", `+token=ghp_${"a".repeat(36)}`],
    ["a fine-grained GitHub token", `+token=github_pat_${"a".repeat(30)}`],
    ["a private key", "+-----BEGIN RSA PRIVATE KEY-----"],
    ["a Slack token", "+x=xoxb-1234567890-abcdef"],
  ])("should block %s in added lines", (_name, line) => {
    const reasons = evaluateFiles([file("src/lib/a.ts", `@@ -0,0 +1 @@\n${line}`)]);
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toMatch(/secret/i);
  });

  it("should ignore secrets on removed or context lines", () => {
    const patch = "@@ -1,2 +1,1 @@\n-const k = 'AKIAABCDEFGHIJKLMNOP';\n context AKIAABCDEFGHIJKLMNOP";
    expect(evaluateFiles([file("src/lib/a.ts", patch)])).toEqual([]);
  });

  it.each([
    "DROP TABLE \"User\";",
    "ALTER TABLE \"User\" DROP COLUMN \"password\";",
    "TRUNCATE TABLE \"Domain\";",
    "DELETE FROM \"Domain\";",
    "drop schema public;",
  ])("should require a human for destructive migration SQL: %s", (sql) => {
    const reasons = evaluateFiles([file("prisma/migrations/2026_x/migration.sql", `@@ -0,0 +1 @@\n+${sql}`)]);
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toMatch(/destructive/i);
  });

  it("should accept additive migrations", () => {
    const sql = 'ALTER TABLE "User" ADD COLUMN "authentikId" TEXT;';
    expect(evaluateFiles([file("prisma/migrations/2026_x/migration.sql", `@@ -0,0 +1 @@\n+${sql}`)])).toEqual([]);
  });

  it("should only treat DROP/DELETE as destructive inside migrations", () => {
    expect(evaluateFiles([file("src/lib/a.ts", "@@ -0,0 +1 @@\n+// DROP TABLE x")])).toEqual([]);
  });

  it("should require a human when a changed file has no scannable diff", () => {
    const reasons = evaluateFiles([{ filename: "src/big.ts", status: "modified" }]);
    expect(reasons).toHaveLength(1);
    expect(reasons[0]).toContain("src/big.ts");
  });

  it("should skip binary/removed/renamed files without a patch", () => {
    expect(evaluateFiles([{ filename: "public/logo.png", status: "added" }])).toEqual([]);
    expect(evaluateFiles([{ filename: "src/old.ts", status: "removed" }])).toEqual([]);
    expect(evaluateFiles([{ filename: "src/new.ts", status: "renamed" }])).toEqual([]);
  });

  it("should require a human when the change is too large", () => {
    const files = Array.from({ length: MAX_FILES + 1 }, (_, i) => file(`src/f${i}.ts`));
    const reasons = evaluateFiles(files);
    expect(reasons.some((r) => r.includes(String(MAX_FILES)))).toBe(true);
  });

  it("should report every problem once", () => {
    const reasons = evaluateFiles([
      file(".github/workflows/cd.yml"),
      file("src/a.ts", "@@ -0,0 +1 @@\n+k='AKIAABCDEFGHIJKLMNOP'"),
    ]);
    expect(reasons).toHaveLength(2);
  });
});
