import { httpGet } from "@/lib/http";
import type { SpamPlacement } from "@/prisma/enums";
import type { SpamTestApiResult } from "@/types";

// ─── Placement Parsing ───────────────────────────────────────────────────────

export function parsePlacementFromApi(placement: string): SpamPlacement {
  switch (placement.toLowerCase()) {
    case "inbox": return "INBOX";
    case "spam": return "SPAM";
    case "promotions": return "PROMOTIONS";
    case "social": return "SOCIAL";
    case "updates": return "UPDATES";
    default: return "OTHER";
  }
}

// ─── API Fetch ───────────────────────────────────────────────────────────────

const API_BASE =
  process.env.SPAM_TEST_API_URL ??
  "https://sxydkib3oc.execute-api.ap-south-1.amazonaws.com/api/spam_test";

/**
 * Fetches spam placement results for a given sender mailbox from the API.
 * Returns null if the request fails.
 */
export async function fetchSpamResultsForMailbox(
  mailboxEmail: string,
): Promise<SpamTestApiResult | null> {
  const url = `${API_BASE}?mailbox=${encodeURIComponent(mailboxEmail)}`;
  return httpGet<SpamTestApiResult>(url);
}
