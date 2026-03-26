"use client"

import { usePathname } from "next/navigation"
import Link from "next/link"
import { Separator } from "@/components/ui/separator"
import { SidebarTrigger } from "@/components/ui/sidebar"
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from "@/components/ui/breadcrumb"
import { QuickBookDialog } from "@/components/bookings/quick-book-dialog"

const ROUTE_LABELS: Record<string, string> = {
  dashboard: "Dashboard",
  customers: "Customers",
  domains: "Domains",
  profiles: "Profiles",
  mailboxes: "Mailboxes",
  bookings: "Bookings",
  analytics: "Analytics",
  settings: "Settings",
  account: "Account",
  "spam-test": "Spam Test",
  config: "Config",
}

export function SiteHeader() {
  const pathname = usePathname()
  const segments = pathname.split("/").filter(Boolean) // e.g. ["dashboard", "customers", "abc123"]

  const crumbs = segments.map((seg, i) => ({
    label: ROUTE_LABELS[seg] ? ROUTE_LABELS[seg] : seg,
    href: "/" + segments.slice(0, i + 1).join("/"),
    isLast: i === segments.length - 1,
    isId: !ROUTE_LABELS[seg] && i > 1,
  }))

  return (
    <header className="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)">
      <div className="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <SidebarTrigger className="-ml-1" />
        <Separator
          orientation="vertical"
          className="mx-2 data-[orientation=vertical]:h-4"
        />
        <Breadcrumb>
          <BreadcrumbList>
            {crumbs.map((crumb, i) => (
              <span key={crumb.href} className="flex items-center gap-1.5">
                {i > 0 && <BreadcrumbSeparator />}
                <BreadcrumbItem>
                  {crumb.isLast ? (
                    <BreadcrumbPage>
                      {crumb.isId ? "Detail" : crumb.label}
                    </BreadcrumbPage>
                  ) : (
                    <BreadcrumbLink asChild>
                      <Link href={crumb.href}>
                        {crumb.isId ? "Detail" : crumb.label}
                      </Link>
                    </BreadcrumbLink>
                  )}
                </BreadcrumbItem>
              </span>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
        <div className="ml-auto">
          <QuickBookDialog variant="icon" />
        </div>
      </div>
    </header>
  )
}
