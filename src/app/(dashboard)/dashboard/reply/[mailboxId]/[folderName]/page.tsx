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
  searchParams: Promise<{ query?: string; mail_show?: string; mail_uid?: string; warmup?: string }>;
}

export default async function ReplyMailboxFolderPage({
  params,
  searchParams,
}: Props) {
  const { mailboxId, folderName } = await params;
  const { query, mail_show: mailShow, mail_uid: mailUid, warmup } = await searchParams;
  const initialUid = mailUid ? (isNaN(parseInt(mailUid, 10)) ? null : parseInt(mailUid, 10)) : null;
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

  const smArr = mailbox.sequencerMailboxes;
  const primarySequencer = smArr && smArr.length > 0 ? smArr[0] : null;

  const seqName = primarySequencer ? primarySequencer.sequencer.name : null;
  const warmupStartedRaw = primarySequencer ? primarySequencer.warmupStartedAt : null;
  const warmupStartedStr = warmupStartedRaw ? warmupStartedRaw.toISOString() : null;
  const warmupSt = primarySequencer ? primarySequencer.warmupStatus : null;
  const vp = mailbox.virtualProfile;
  const profileName = vp ? `${vp.firstName} ${vp.lastName}` : null;
  const profilePhotoUrl = vp ? vp.photoUrl : null;
  const domainCustomer = mailbox.domain ? mailbox.domain.customer : null;
  const customerName = domainCustomer ? domainCustomer.name : null;

  const serialized = serializeForClient({
    id: mailbox.id,
    emailAddress: mailbox.emailAddress,
    provider: mailbox.provider,
    status: mailbox.status,
    sequencerName: seqName,
    warmupStartedAt: warmupStartedStr,
    warmupStatus: warmupSt,
    profileName: profileName,
    profilePhotoUrl: profilePhotoUrl ? profilePhotoUrl : null,
    customerName: customerName ? customerName : null,
  });

  return (
    <ReplyMailboxClient
      mailbox={serialized}
      initialFolders={initialFolders}
      initialFolder={decodedFolder}
      initialQuery={query ?? ""}
      initialMessageId={mailShow ?? null}
      initialUid={initialUid}
      initialHideWarmup={warmup !== "show"}
    />
  );
}
