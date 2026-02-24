import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findAllTags } from "@/repositories/tag.repository";
import { findAllSequencers } from "@/repositories/sequencer.repository";
import { TagListClient } from "@/components/tags/tag-list-client";
import { serializeForClient } from "@/lib/utils";
import type { TagRow, SequencerOption } from "@/types";

export default async function TagsPage() {
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;

  const [tags, sequencers] = await Promise.all([
    findAllTags(userId),
    findAllSequencers(userId),
  ]);

  // Only show ACTIVE sequencers for provider sync
  const activeSequencers = sequencers
    .filter((s: { type: string; status: string }) => s.status === "ACTIVE")
    .map((s: { id: string; name: string; type: string }) => ({ id: s.id, name: s.name, type: s.type }));

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <div className="px-4 lg:px-6">
          <TagListClient
            tags={serializeForClient(tags) as unknown as TagRow[]}
            sequencers={serializeForClient(activeSequencers) as SequencerOption[]}
          />
        </div>
      </div>
    </div>
  );
}
