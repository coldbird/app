import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { resolveImapConfig } from "@/lib/resolve-mail-config";
import { listFolders } from "@/services/imap.service";
import { serializeForClient } from "@/lib/utils";
import { ReplyMailboxClient } from "@/components/reply/reply-mailbox-client";
import type { EmailFolder } from "@/types/reply.types";

interface Props {
  params: Promise<{ mailboxId: string; folderName: string }>;
  searchParams: Promise<{ query?: string; mail_show?: string; warmup?: string }>;
}

export default async function ReplyMailboxFolderPage({
  params,
  searchParams,
}: Props) {
  const { mailboxId, folderName } = await params;
  const { query, mail_show: mailShow, warmup } = await searchParams;
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const mailbox = await findMailboxById(mailboxId, session.user.id);
  if (!mailbox) notFound();

  const decodedFolder = decodeURIComponent(folderName);

  // Load folders server-side to avoid client-side setState-in-effect
  let initialFolders: EmailFolder[] = [];
  const imapConfig = resolveImapConfig(mailbox);
  if (imapConfig) {
    try {
      initialFolders = await listFolders(imapConfig);
    } catch {
      // Non-critical — client will show empty folder list
    }
  }

  const primarySequencer = mailbox.sequencerMailboxes?.[0] ?? null;

  const serialized = serializeForClient({
    id: mailbox.id,
    emailAddress: mailbox.emailAddress,
    provider: mailbox.provider,
    status: mailbox.status,
    sequencerName: primarySequencer?.sequencer.name ?? null,
    warmupStartedAt: primarySequencer?.warmupStartedAt?.toISOString() ?? null,
    warmupStatus: primarySequencer?.warmupStatus ?? null,
    profileName: mailbox.virtualProfile
      ? `${mailbox.virtualProfile.firstName} ${mailbox.virtualProfile.lastName}`
      : null,
    profilePhotoUrl: mailbox.virtualProfile?.photoUrl ?? null,
    customerName: mailbox.domain?.customer?.name ?? null,
  });

  return (
    <ReplyMailboxClient
      mailbox={serialized}
      initialFolders={initialFolders}
      initialFolder={decodedFolder}
      initialQuery={query ?? ""}
      initialMessageId={mailShow ?? null}
      initialHideWarmup={warmup !== "show"}
    />
  );
}
