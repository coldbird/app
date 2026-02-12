import { findAllVirtualProfiles } from "@/repositories/virtual-profile.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { ProfileListClient } from "@/components/profiles/profile-list-client";

export default async function ProfilesPage() {
  const [profiles, customers] = await Promise.all([
    findAllVirtualProfiles(),
    findAllCustomers(),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <ProfileListClient
          profiles={JSON.parse(JSON.stringify(profiles))}
          customers={JSON.parse(JSON.stringify(customers.map((c: { id: string; name: string }) => ({ id: c.id, name: c.name }))))}
        />
      </div>
    </div>
  );
}
