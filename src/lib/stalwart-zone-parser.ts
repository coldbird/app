/**
 * Parses the BIND-format `dnsZoneFile` string returned by Stalwart's
 * `x:Domain/get` JMAP call.
 *
 * Only the record types we sync to Cloudflare are emitted (TXT, MX, CNAME).
 * SRV and any unrecognized lines are silently ignored.
 *
 * Wire-format notes (from a live Stalwart v1.0 response):
 *   - Names always end with `.` (FQDN) — stripped on output.
 *   - MX targets end with `.` — stripped on output.
 *   - Multi-string TXT records use the BIND continuation syntax:
 *         name. IN TXT (
 *             "first chunk"
 *             "second chunk"
 *         )
 *     The chunks must be concatenated (NOT space-joined) to form the value.
 */

export type StalwartDnsRecord =
  | { type: "TXT"; name: string; content: string }
  | { type: "MX"; name: string; content: string; priority: number }
  | { type: "CNAME"; name: string; content: string };

function stripTrailingDot(s: string): string {
  return s.endsWith(".") ? s.slice(0, -1) : s;
}

function extractQuotedChunks(s: string): string {
  // Pull every "..." run and concatenate them (BIND semantics).
  const matches = s.match(/"([^"]*)"/g);
  if (!matches) return "";
  return matches.map((m) => m.slice(1, -1)).join("");
}

export function parseStalwartZoneFile(zoneFile: string): StalwartDnsRecord[] {
  if (!zoneFile) return [];

  const records: StalwartDnsRecord[] = [];

  // First, fold multi-line `( ... )` blocks onto a single logical line so
  // each record is one line to parse. BIND only opens `(` after the type.
  const folded = foldContinuations(zoneFile);

  for (const rawLine of folded.split("\n")) {
    const line = rawLine.trim();
    if (!line) continue;

    // Format: <name>. IN <TYPE> <rest>
    const match = line.match(/^(\S+)\s+IN\s+(\S+)\s+(.+)$/i);
    if (!match) continue;

    const [, fqdn, type, rest] = match;
    const name = stripTrailingDot(fqdn);

    switch (type.toUpperCase()) {
      case "TXT": {
        const content = extractQuotedChunks(rest);
        if (content) records.push({ type: "TXT", name, content });
        break;
      }
      case "MX": {
        // <priority> <target>.
        const mxMatch = rest.match(/^(\d+)\s+(\S+)$/);
        if (mxMatch) {
          records.push({
            type: "MX",
            name,
            content: stripTrailingDot(mxMatch[2]),
            priority: Number(mxMatch[1]),
          });
        }
        break;
      }
      case "CNAME": {
        records.push({ type: "CNAME", name, content: stripTrailingDot(rest.trim()) });
        break;
      }
      // Skip SRV / others — out of scope for the re-sync flow.
    }
  }

  return records;
}

/**
 * Collapses BIND `( ... )` continuation blocks into a single line so the
 * line-by-line parser above can treat each record uniformly.
 */
function foldContinuations(zoneFile: string): string {
  let out = "";
  let depth = 0;
  for (const ch of zoneFile) {
    if (ch === "(") {
      depth++;
      continue;
    }
    if (ch === ")") {
      depth = Math.max(0, depth - 1);
      continue;
    }
    if (ch === "\n" && depth > 0) {
      out += " ";
      continue;
    }
    out += ch;
  }
  return out;
}
