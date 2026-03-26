"use client"

import * as React from "react"
import {
  IconChartBar,
  IconDashboard,
  IconHelp,
  IconMail,
  IconSettings,
  IconUsers,
  IconWorld,
  IconUserCircle,
  IconPlugConnected,
  IconFlame,
  IconCloudDataConnection,
  IconCalendarEvent,
  IconMessageReply,
  IconTag,
  IconShieldSearch,
} from "@tabler/icons-react"

import { Logo } from "@/components/shared"
import { NavMain } from "@/components/nav-main"
import { NavSecondary } from "@/components/nav-secondary"
import { NavUser } from "@/components/nav-user"
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar"

const data = {
  navMain: [
    {
      title: "Dashboard",
      url: "/dashboard",
      icon: IconDashboard,
    },
    {
      title: "Customers",
      url: "/dashboard/customers",
      icon: IconUsers,
    },
    {
      title: "Domains",
      url: "/dashboard/domains",
      icon: IconWorld,
    },
    {
      title: "Domain Providers",
      url: "/dashboard/domain-providers",
      icon: IconCloudDataConnection,
    },
    {
      title: "Profiles",
      url: "/dashboard/profiles",
      icon: IconUserCircle,
    },
    {
      title: "Mailboxes",
      url: "/dashboard/mailboxes",
      icon: IconMail,
    },
    {
      title: "Sequencers",
      url: "/dashboard/sequencers",
      icon: IconPlugConnected,
    },
    {
      title: "Warmup Strategies",
      url: "/dashboard/warmup-strategies",
      icon: IconFlame,
    },
    {
      title: "Tags",
      url: "/dashboard/tags",
      icon: IconTag,
    },
    {
      title: "Bookings",
      url: "/dashboard/bookings",
      icon: IconCalendarEvent,
    },
    {
      title: "Reply",
      url: "/dashboard/reply",
      icon: IconMessageReply,
    },
    {
      title: "Spam Test",
      url: "/dashboard/spam-test",
      icon: IconShieldSearch,
    },
  ],
  navSecondary: [
    {
      title: "Analytics",
      url: "/dashboard/analytics",
      icon: IconChartBar,
    },
    {
      title: "Settings",
      url: "/dashboard/settings",
      icon: IconSettings,
    },
    {
      title: "Help",
      url: "#",
      icon: IconHelp,
    },
  ],
}

export function AppSidebar({
  user,
  ...props
}: React.ComponentProps<typeof Sidebar> & {
  user: { name: string; email: string; avatar: string }
}) {
  return (
    <Sidebar collapsible="offcanvas" {...props}>
      <SidebarHeader>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton
              asChild
              className="data-[slot=sidebar-menu-button]:!p-1.5"
            >
              <a href="/dashboard">
                <Logo size="sm" />
              </a>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
      </SidebarHeader>
      <SidebarContent>
        <NavMain items={data.navMain} />
        <NavSecondary items={data.navSecondary} className="mt-auto" />
      </SidebarContent>
      <SidebarFooter>
        <NavUser user={user} />
      </SidebarFooter>
    </Sidebar>
  )
}
