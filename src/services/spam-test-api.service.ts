import { httpGet } from "@/lib/http";
import type { SpamPlacement } from "@/prisma/enums";
import type { SpamTestApiResult } from "@/types";

// ─── Placement Parsing ───────────────────────────────────────────────────────

const LABEL_PLACEMENT_MAP: Record<string, SpamPlacement> = {
  INBOX: "INBOX",
  SPAM: "SPAM",
  CATEGORY_PROMOTIONS: "PROMOTIONS",
  CATEGORY_SOCIAL: "SOCIAL",
  CATEGORY_UPDATES: "UPDATES",
};

export function parseLabelsToPlacement(labels: string): SpamPlacement {
  const parts = labels.split(",").map((l) => l.trim().toUpperCase());
  for (const part of parts) {
    if (part in LABEL_PLACEMENT_MAP) {
      return LABEL_PLACEMENT_MAP[part];
    }
  }
  return "OTHER";
}

// ─── Date Parsing ────────────────────────────────────────────────────────────

/** Parses a .NET serialized date string "/Date(1234567890000)/" to a JS Date. */
export function parseDotNetDate(dateString: string): Date {
  const match = /\/Date\((\d+)\)\//.exec(dateString);
  if (!match) return new Date();
  return new Date(parseInt(match[1], 10));
}

// ─── API Fetch ───────────────────────────────────────────────────────────────

const API_URL = process.env.SPAM_TEST_API_URL ?? "";

/**
 * Fetches spam test results for a given sender address from the external API.
 * Returns an empty array if the API URL is not configured.
 */
export async function fetchSpamResultsForMailbox(
  fromAddress: string,
): Promise<SpamTestApiResult[]> {
  if (!API_URL) return [];

  const url = `${API_URL}?fromAddress=${encodeURIComponent(fromAddress)}`;
  const results = await httpGet<SpamTestApiResult[]>(url);
  return results ?? [];
}
