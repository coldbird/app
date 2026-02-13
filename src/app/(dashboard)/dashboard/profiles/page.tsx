import { auth } from "@/lib/auth";
import { findAllVirtualProfiles } from "@/repositories/virtual-profile.repository";
import { findAllCustomers } from "@/repositories/customer.repository";
import { ProfileListClient } from "@/components/profiles/profile-list-client";
import { serializeForClient } from "@/lib/utils";

export default async function ProfilesPage() {
  const session = await auth();
  const userId = session!.user!.id;
  const [profiles, customers] = await Promise.all([
    findAllVirtualProfiles(userId),
    findAllCustomers(userId),
  ]);

  return (
    <div className="@container/main flex flex-1 flex-col gap-2">
      <div className="flex flex-col gap-4 py-4 md:gap-6 md:py-6">
        <ProfileListClient
          profiles={serializeForClient(profiles)}
          customers={serializeForClient(customers.map((c: { id: string; name: string }) => ({ id: c.id, name: c.name })))}
        />
      </div>
    </div>
  );
}
