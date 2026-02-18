import { auth } from "@/lib/auth";
import { redirect, notFound } from "next/navigation";
import { findMailboxById } from "@/repositories/mailbox.repository";
import { DASHBOARD_ROUTES } from "@/lib/constants";

interface Props {
  params: Promise<{ mailboxId: string }>;
}

/**
 * /reply/[mailboxId] → redirects to /reply/[mailboxId]/INBOX
 */
export default async function ReplyMailboxPage({ params }: Props) {
  const { mailboxId } = await params;
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const mailbox = await findMailboxById(mailboxId, session.user.id);
  if (!mailbox) notFound();

  redirect(`${DASHBOARD_ROUTES.REPLY}/${mailboxId}/INBOX`);
}
