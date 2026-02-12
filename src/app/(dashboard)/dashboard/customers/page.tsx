import { findAllCustomers } from "@/repositories/customer.repository";
import { CustomerListClient } from "@/components/customers/customer-list-client";

export default async function CustomersPage() {
  const customers = await findAllCustomers();

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <CustomerListClient customers={JSON.parse(JSON.stringify(customers))} />
      </div>
    </div>
  );
}
