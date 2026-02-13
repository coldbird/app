import { auth } from "@/lib/auth";
import { findAllCustomers } from "@/repositories/customer.repository";
import { CustomerListClient } from "@/components/customers/customer-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function CustomersPage() {
  const session = await auth();
  const userId = session!.user!.id;
  const customers = await findAllCustomers(userId);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <CustomerListClient customers={serializeForClient(customers)} />
      </div>
    </div>
  );
}
