import { notFound, redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { findCustomerById } from "@/repositories/customer.repository";
import { CustomerDetailClient } from "@/components/customers/customer-detail-client";
import { serializeForClient } from "@/lib/utils";

export default async function CustomerDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const session = await auth();
  if (!session?.user?.id) { redirect("/login"); }
  const userId = session.user.id;
  const customer = await findCustomerById(id, userId);

  if (!customer) {
    notFound();
  }

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <CustomerDetailClient customer={serializeForClient(customer)} />
      </div>
    </div>
  );
}
