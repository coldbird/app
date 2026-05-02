#!/usr/bin/env tsx

import fs from "node:fs";
import { spawnSync } from "node:child_process";

type CliOptions = {
  envFile: string;
  repo?: string;
  environment?: string;
  include: Set<string>;
  exclude: Set<string>;
  excludePublic: boolean;
  dryRun: boolean;
};

type ParsedEntry = {
  key: string;
  value: string;
};

function printUsage(): void {
  console.info(`Usage:
  tsx scripts/push-github-secrets.ts [options]

Options:
  --env-file <path>      Path to env file (default: .env)
  --repo <owner/name>    GitHub repository (default: current gh repo)
  --environment <name>   Set environment-level values (secrets + vars)
  --include <a,b,c>      Push only these keys
  --exclude <a,b,c>      Skip these keys
  --exclude-public       Skip NEXT_PUBLIC_* keys
  --dry-run              Print what would be pushed, without updating GitHub
  --help                 Show this help

Examples:
  npm run secrets:push
  npm run secrets:push -- --dry-run
  npm run secrets:push -- --repo owner/repo --include CRON_SECRET,AUTH_SECRET
  npm run secrets:push -- --environment production --exclude DATABASE_URL
  npm run secrets:push -- --exclude-public
`);
}

function parseCsvKeys(value: string): Set<string> {
  return new Set(
    value
      .split(",")
      .map((part) => part.trim())
      .filter((part) => part.length > 0),
  );
}

function parseArgs(argv: string[]): CliOptions {
  const options: CliOptions = {
    envFile: ".env",
    include: new Set<string>(),
    exclude: new Set<string>(),
    excludePublic: false,
    dryRun: false,
  };

  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];

    if (arg === "--help") {
      printUsage();
      process.exit(0);
    }

    if (arg === "--dry-run") {
      options.dryRun = true;
      continue;
    }

    if (arg === "--exclude-public") {
      options.excludePublic = true;
      continue;
    }

    if (arg === "--env-file") {
      const value = argv[i + 1];
      if (!value) throw new Error("Missing value for --env-file");
      options.envFile = value;
      i += 1;
      continue;
    }

    if (arg === "--repo") {
      const value = argv[i + 1];
      if (!value) throw new Error("Missing value for --repo");
      options.repo = value;
      i += 1;
      continue;
    }

    if (arg === "--environment") {
      const value = argv[i + 1];
      if (!value) throw new Error("Missing value for --environment");
      options.environment = value;
      i += 1;
      continue;
    }

    if (arg === "--include") {
      const value = argv[i + 1];
      if (!value) throw new Error("Missing value for --include");
      options.include = parseCsvKeys(value);
      i += 1;
      continue;
    }

    if (arg === "--exclude") {
      const value = argv[i + 1];
      if (!value) throw new Error("Missing value for --exclude");
      options.exclude = parseCsvKeys(value);
      i += 1;
      continue;
    }

    throw new Error(`Unknown argument: ${arg}`);
  }

  return options;
}

function stripInlineComment(valueRaw: string): string {
  let inSingle = false;
  let inDouble = false;
  let escaped = false;
  let out = "";

  for (let i = 0; i < valueRaw.length; i += 1) {
    const ch = valueRaw[i];

    if (escaped) {
      out += ch;
      escaped = false;
      continue;
    }

    if (ch === "\\" && inDouble) {
      out += ch;
      escaped = true;
      continue;
    }

    if (ch === "'" && !inDouble) {
      inSingle = !inSingle;
      out += ch;
      continue;
    }

    if (ch === '"' && !inSingle) {
      inDouble = !inDouble;
      out += ch;
      continue;
    }

    if (ch === "#" && !inSingle && !inDouble) {
      const prev = i === 0 ? " " : valueRaw[i - 1];
      if (/\s/.test(prev)) {
        break;
      }
    }

    out += ch;
  }

  return out.trim();
}

function decodeQuotedValue(raw: string): string {
  if (raw.length >= 2 && raw.startsWith('"') && raw.endsWith('"')) {
    const inner = raw.slice(1, -1);
    return inner
      .replace(/\\n/g, "\n")
      .replace(/\\r/g, "\r")
      .replace(/\\t/g, "\t")
      .replace(/\\"/g, '"')
      .replace(/\\\\/g, "\\");
  }

  if (raw.length >= 2 && raw.startsWith("'") && raw.endsWith("'")) {
    return raw.slice(1, -1);
  }

  return raw;
}

function parseEnvContent(content: string): ParsedEntry[] {
  const entries: ParsedEntry[] = [];
  const lines = content.split(/\r?\n/);

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    const normalized = trimmed.startsWith("export ")
      ? trimmed.slice("export ".length).trim()
      : trimmed;

    const eqIndex = normalized.indexOf("=");
    if (eqIndex <= 0) continue;

    const key = normalized.slice(0, eqIndex).trim();
    if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(key)) continue;

    const valueRaw = normalized.slice(eqIndex + 1).trimStart();
    const noComment = stripInlineComment(valueRaw);
    const value = decodeQuotedValue(noComment);

    entries.push({ key, value });
  }

  return entries;
}

function runGh(args: string[], input?: string): { ok: boolean; stdout: string; stderr: string } {
  const result = spawnSync("gh", args, {
    encoding: "utf8",
    input,
  });

  return {
    ok: result.status === 0,
    stdout: result.stdout ?? "",
    stderr: result.stderr ?? "",
  };
}

function resolveRepo(explicitRepo?: string): string {
  if (explicitRepo) return explicitRepo;

  const result = runGh(["repo", "view", "--json", "nameWithOwner", "-q", ".nameWithOwner"]);
  if (!result.ok) {
    throw new Error(
      `Failed to resolve repo from gh. Pass --repo explicitly. ${result.stderr.trim()}`,
    );
  }

  const repo = result.stdout.trim();
  if (!repo) throw new Error("Could not resolve repository from gh CLI output.");
  return repo;
}

function checkGhReady(): void {
  const version = runGh(["--version"]);
  if (!version.ok) {
    throw new Error("GitHub CLI (gh) is required. Install it first: https://cli.github.com/");
  }

  const auth = runGh(["auth", "status"]);
  if (!auth.ok) {
    throw new Error("gh is not authenticated. Run: gh auth login");
  }
}

function shouldIncludeKey(key: string, options: CliOptions): boolean {
  if (options.excludePublic && key.startsWith("NEXT_PUBLIC_")) return false;

  if (options.include.size > 0 && !options.include.has(key)) return false;

  if (options.exclude.has(key)) return false;

  return true;
}

function isPublicKey(key: string): boolean {
  return key.startsWith("NEXT_PUBLIC_");
}

function dedupeEntries(entries: ParsedEntry[]): {
  deduped: ParsedEntry[];
  duplicateKeys: string[];
} {
  const map = new Map<string, string>();
  const duplicates = new Set<string>();

  for (const entry of entries) {
    if (map.has(entry.key)) {
      duplicates.add(entry.key);
    }
    // Last key in the file wins (common .env convention).
    map.set(entry.key, entry.value);
  }

  const deduped = Array.from(map.entries()).map(([key, value]) => ({ key, value }));
  return {
    deduped,
    duplicateKeys: Array.from(duplicates.values()),
  };
}

function main(): void {
  const options = parseArgs(process.argv.slice(2));

  if (!fs.existsSync(options.envFile)) {
    throw new Error(`Env file not found: ${options.envFile}`);
  }

  if (!options.dryRun) {
    checkGhReady();
  }

  const repo = options.dryRun
    ? (options.repo ?? "<current-gh-repo>")
    : resolveRepo(options.repo);
  const content = fs.readFileSync(options.envFile, "utf8");
  const parsed = parseEnvContent(content);
  const { deduped, duplicateKeys } = dedupeEntries(parsed);

  if (duplicateKeys.length > 0) {
    console.warn(
      `Duplicate keys found in ${options.envFile}: ${duplicateKeys.join(", ")}. Using the last value for each.`,
    );
  }

  const filtered = deduped.filter((entry) => shouldIncludeKey(entry.key, options));

  if (filtered.length === 0) {
    console.info("No matching keys found to push.");
    return;
  }

  let pushedSecrets = 0;
  let pushedVariables = 0;
  let skippedEmpty = 0;

  console.info(
    `${options.dryRun ? "[dry-run] " : ""}Target repo: ${repo}${
      options.environment ? ` (env: ${options.environment})` : ""
    }`,
  );

  for (const entry of filtered) {
    if (entry.value.length === 0) {
      skippedEmpty += 1;
      console.warn(`Skipping empty value: ${entry.key}`);
      continue;
    }

    const publicVar = isPublicKey(entry.key);
    const args = publicVar
      ? ["variable", "set", entry.key, "--repo", repo, "--body", entry.value]
      : ["secret", "set", entry.key, "--repo", repo, "--body", entry.value];
    if (options.environment) args.push("--env", options.environment);

    if (options.dryRun) {
      console.info(`[dry-run] Would set ${publicVar ? "variable" : "secret"}: ${entry.key}`);
      if (publicVar) {
        pushedVariables += 1;
      } else {
        pushedSecrets += 1;
      }
      continue;
    }

    const result = runGh(args);
    if (!result.ok) {
      throw new Error(`Failed to set ${entry.key}: ${result.stderr.trim()}`);
    }

    console.info(`Set ${publicVar ? "variable" : "secret"}: ${entry.key}`);
    if (publicVar) {
      pushedVariables += 1;
    } else {
      pushedSecrets += 1;
    }
  }

  console.info(
    `Done. processed=${filtered.length}, secrets=${pushedSecrets}, vars=${pushedVariables}, skippedEmpty=${skippedEmpty}`,
  );
}

try {
  main();
} catch (error) {
  const message = error instanceof Error ? error.message : "Unknown error";
  console.error(`Error: ${message}`);
  process.exit(1);
}
