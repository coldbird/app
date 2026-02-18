import { auth } from "@/lib/auth";
import { redirect } from "next/navigation";
import { findMailboxOptions } from "@/repositories/mailbox.repository";
import { serializeForClient } from "@/lib/utils";
import { ReplyLandingClient } from "@/components/reply/reply-landing-client";

export default async function ReplyPage() {
  const session = await auth();
  if (!session?.user?.id) redirect("/auth/login");

  const mailboxes = await findMailboxOptions(session.user.id);
  const serialized = serializeForClient(mailboxes);

  return <ReplyLandingClient mailboxes={serialized} />;
}
