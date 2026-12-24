/**
 * Rules the automatic PR reviewer applies before it approves and merges.
 * Anything it can't clear is left for a human.
 *
 * Plain CommonJS so `.github/workflows/pr-review.yml` can load it without a
 * build step.
 */

const MAX_FILES = 300;

const HUMAN_ONLY_PATHS = [
  /^\.github\/(workflows\/|CODEOWNERS$)/,
  /^\.env(\.|$)/,
  /^sst\.config\.ts$/,
];

const SECRET_PATTERNS = [
  /AKIA[0-9A-Z]{16}/,
  /ghp_[A-Za-z0-9]{36}/,
  /github_pat_[A-Za-z0-9_]{22,}/,
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/,
  /xox[baprs]-[A-Za-z0-9-]{10,}/,
];

const MIGRATION_PATH = /^prisma\/migrations\/.+\.sql$/;
const DESTRUCTIVE_SQL = /\bDROP\s+(TABLE|COLUMN|SCHEMA|DATABASE)\b|\bTRUNCATE\b|\bDELETE\s+FROM\b/i;

function addedLines(patch) {
  return patch
    .split("\n")
    .filter((line) => line.startsWith("+") && !line.startsWith("+++"))
    .map((line) => line.slice(1));
}

/**
 * @param {{ filename: string, status?: string, patch?: string }[]} files
 * @returns {string[]} reasons a human is needed; empty means safe to auto-merge
 */
function evaluateFiles(files) {
  const reasons = [];

  if (files.length > MAX_FILES) {
    reasons.push(`The change touches more than ${MAX_FILES} files.`);
  }

  for (const { filename, status, patch } of files) {
    if (HUMAN_ONLY_PATHS.some((re) => re.test(filename))) {
      reasons.push(`\`${filename}\` changes CI/CD, deploy config or environment files.`);
      continue;
    }

    if (patch === undefined) {
      if (status === "modified" || status === "added" || status === "changed") {
        // Binary files and GitHub-truncated diffs both land here; only text can be scanned.
        if (!/\.(png|jpe?g|gif|webp|ico|svg|woff2?|ttf|otf|pdf)$/i.test(filename)) {
          reasons.push(`\`${filename}\` has no diff to scan (too large?).`);
        }
      }
      continue;
    }

    const lines = addedLines(patch);
    if (lines.some((line) => SECRET_PATTERNS.some((re) => re.test(line)))) {
      reasons.push(`\`${filename}\` appears to add a secret.`);
    }
    if (MIGRATION_PATH.test(filename) && lines.some((line) => DESTRUCTIVE_SQL.test(line))) {
      reasons.push(`\`${filename}\` contains destructive SQL (DROP/TRUNCATE/DELETE).`);
    }
  }

  return reasons;
}

module.exports = { evaluateFiles, MAX_FILES };
