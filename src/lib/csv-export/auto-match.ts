/** Auto-match sample CSV headers to mailbox export fields using fuzzy similarity. */

import { FIELD_CATALOG, MAILBOX_EXPORT_FIELDS, type MailboxExportField } from "./field-catalog";

// ─── Types ──────────────────────────────────────────────────────────────

export interface AutoMatchResult {
  readonly mapping: Readonly<Record<string, MatchEntry>>;
  readonly matchedCount: number;
  readonly ambiguousCount: number;
}

export interface MatchEntry {
  readonly field: MailboxExportField | null;
  readonly confidence: "auto" | "suggested" | "none";
}

// ─── Dice coefficient on bigrams ────────────────────────────────────────

function normalize(s: string): string {
  return s.toLowerCase().replace(/[^a-z0-9]/g, " ").trim();
}

function bigrams(s: string): Set<string> {
  const result = new Set<string>();
  const n = normalize(s);
  for (let i = 0; i < n.length - 1; i++) {
    result.add(n.slice(i, i + 2));
  }
  return result;
}

function diceCoefficient(a: string, b: string): number {
  const biA = bigrams(a);
  const biB = bigrams(b);
  if (biA.size === 0 && biB.size === 0) return 1;
  if (biA.size === 0 || biB.size === 0) return 0;

  let intersection = 0;
  for (const bi of biA) {
    if (biB.has(bi)) intersection++;
  }

  return (2 * intersection) / (biA.size + biB.size);
}

// ─── Auto-match ─────────────────────────────────────────────────────────

const AUTO_THRESHOLD = 0.8;
const SUGGEST_THRESHOLD = 0.5;

export function autoMatchHeaders(
  sampleHeaders: readonly string[],
): AutoMatchResult {
  const mapping: Record<string, MatchEntry> = {};
  const usedFields = new Set<MailboxExportField>();
  let matchedCount = 0;
  let ambiguousCount = 0;

  for (const header of sampleHeaders) {
    const normalizedHeader = normalize(header);
    let bestField: MailboxExportField | null = null;
    let bestScore = 0;

    for (const fieldKey of MAILBOX_EXPORT_FIELDS) {
      if (usedFields.has(fieldKey)) continue;

      const descriptor = FIELD_CATALOG[fieldKey];
      // Check exact synonym match first (very cheap)
      const synonymMatch = descriptor.synonyms.some(
        (s) => normalize(s) === normalizedHeader,
      );
      if (synonymMatch) {
        bestField = fieldKey;
        bestScore = 1;
        break;
      }

      // Dice coefficient against label and all synonyms
      const candidates = [descriptor.label, ...descriptor.synonyms];
      for (const candidate of candidates) {
        const score = diceCoefficient(header, candidate);
        if (score > bestScore) {
          bestScore = score;
          bestField = fieldKey;
        }
      }
    }

    if (bestField && bestScore >= AUTO_THRESHOLD) {
      mapping[header] = { field: bestField, confidence: "auto" };
      usedFields.add(bestField);
      matchedCount++;
    } else if (bestField && bestScore >= SUGGEST_THRESHOLD) {
      mapping[header] = { field: bestField, confidence: "suggested" };
      ambiguousCount++;
    } else {
      mapping[header] = { field: null, confidence: "none" };
      ambiguousCount++;
    }
  }

  return { mapping, matchedCount, ambiguousCount };
}
