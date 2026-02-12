import { SEQUENCER_TYPE } from "@/types";
import { instantlyProvider } from "./instantly.provider";
import type { SequencerProvider } from "./types";

/** Factory — returns the correct provider implementation for a given sequencer type */
export function getProvider(type: string): SequencerProvider {
  switch (type) {
    case SEQUENCER_TYPE.INSTANTLY:
      return instantlyProvider;
    case SEQUENCER_TYPE.SMARTLEAD:
    case SEQUENCER_TYPE.PLUSVIBE:
    case SEQUENCER_TYPE.EMAIL_BISON:
      throw new Error(`Provider "${type}" is not yet supported.`);
    default:
      throw new Error(`Unknown sequencer type: ${type}`);
  }
}

export type { SequencerProvider, WarmupConfig, AddMailboxResult, ProviderWarmupStatus } from "./types";
