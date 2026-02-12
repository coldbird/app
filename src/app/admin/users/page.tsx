import { ComingSoonGrid } from "@/components/shared";
import { IconUsers, IconShieldLock } from "@tabler/icons-react";

export default function AdminUsersPage() {
  return (
    <ComingSoonGrid
      title="User Management"
      description="Manage platform users, roles, and permissions."
      sections={[
        {
          title: "User List",
          description: "View and manage all registered users.",
          icon: IconUsers,
        },
        {
          title: "Roles & Permissions",
          description: "Configure user roles and access controls.",
          icon: IconShieldLock,
        },
      ]}
    />
  );
}
