import type { ActionResult } from "@/types";
import { httpGet, httpPost } from "@/lib/http";
import type {
  SequencerProvider,
  AddMailboxResult,
  WarmupConfig,
  ProviderWarmupStatus,
} from "./types";

const BASE_URL = "https://api.instantly.ai/api/v1";

interface InstantlyAccount {
  readonly email?: string;
}

interface InstantlyAccountList {
  readonly accounts?: InstantlyAccount[];
}

export const instantlyProvider: SequencerProvider = {
  async validateApiKey(apiKey: string): Promise<ActionResult> {
    const result = await httpGet<InstantlyAccountList>(
      `${BASE_URL}/account/list`,
      { params: { api_key: apiKey, limit: 1 } },
    );
    if (!result) {
      return { success: false, error: "Invalid API key or Instantly is unreachable." };
    }
    return { success: true };
  },

  async addMailbox(
    apiKey: string,
    email: string,
    firstName: string,
    lastName: string,
  ): Promise<ActionResult<AddMailboxResult>> {
    const result = await httpPost<{ email?: string }>(
      `${BASE_URL}/account/add`,
      {
        api_key: apiKey,
        email,
        first_name: firstName,
        last_name: lastName,
      },
    );
    if (!result?.email) {
      return { success: false, error: "Failed to add mailbox to Instantly." };
    }
    return { success: true, data: { providerAccountId: result.email } };
  },

  async removeMailbox(apiKey: string, providerAccountId: string): Promise<ActionResult> {
    const result = await httpPost<{ status?: string }>(
      `${BASE_URL}/account/remove`,
      { api_key: apiKey, email: providerAccountId },
    );
    if (!result) {
      return { success: false, error: "Failed to remove mailbox from Instantly." };
    }
    return { success: true };
  },

  async startWarmup(
    apiKey: string,
    providerAccountId: string,
    config: WarmupConfig,
  ): Promise<ActionResult> {
    const result = await httpPost<{ status?: string }>(
      `${BASE_URL}/account/warmup/enable`,
      {
        api_key: apiKey,
        email: providerAccountId,
        daily_limit: config.initialDailyLimit,
        read_emulation: config.readEmulation,
        warmup_increment: config.initialIncreasePerDay ? 1 : 0,
        open_rate: config.openRate,
      },
    );
    if (!result) {
      return { success: false, error: "Failed to start warmup on Instantly." };
    }
    return { success: true };
  },

  async pauseWarmup(apiKey: string, providerAccountId: string): Promise<ActionResult> {
    const result = await httpPost<{ status?: string }>(
      `${BASE_URL}/account/warmup/pause`,
      { api_key: apiKey, email: providerAccountId },
    );
    if (!result) {
      return { success: false, error: "Failed to pause warmup on Instantly." };
    }
    return { success: true };
  },

  async getWarmupStatus(
    apiKey: string,
    providerAccountId: string,
  ): Promise<ActionResult<ProviderWarmupStatus>> {
    const result = await httpGet<{ warmup_status?: string }>(
      `${BASE_URL}/account/status`,
      { params: { api_key: apiKey, email: providerAccountId } },
    );
    if (!result) {
      return { success: false, error: "Failed to get warmup status from Instantly." };
    }
    const raw = result.warmup_status?.toUpperCase() ?? "PENDING";
    const statusMap: Record<string, ProviderWarmupStatus["status"]> = {
      ACTIVE: "WARMING",
      COMPLETED: "WARMED",
      PAUSED: "PAUSED",
      FAILED: "FAILED",
    };
    const status = statusMap[raw] ?? "WARMING";
    return { success: true, data: { status } };
  },
};
