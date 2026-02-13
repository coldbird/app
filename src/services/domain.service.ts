import type { ActionResult } from "@/types";
import type { DnsStatus } from "@/prisma/enums";
import {
  findAllDomains,
  findDomainById,
  findDomainByName,
  createDomain,
  updateDomain,
  deleteDomain,
} from "@/repositories/domain.repository";
import { findCustomerById } from "@/repositories/customer.repository";

export async function listDomains(): Promise<ActionResult<Awaited<ReturnType<typeof findAllDomains>>>> {
  const domains = await findAllDomains();
  return { success: true, data: domains };
}

export async function getDomain(id: string): Promise<ActionResult<Awaited<ReturnType<typeof findDomainById>>>> {
  const domain = await findDomainById(id);
  if (!domain) {
    return { success: false, error: "Domain not found." };
  }
  return { success: true, data: domain };
}

export async function addDomain(data: {
  name: string;
  customerId: string;
}): Promise<ActionResult> {
  const customer = await findCustomerById(data.customerId);
  if (!customer) {
    return { success: false, error: "Customer not found." };
  }

  const existing = await findDomainByName(data.name);
  if (existing) {
    return {
      success: false,
      error: "Validation failed.",
      fieldErrors: { name: ["This domain is already registered."] },
    };
  }

  await createDomain(data);
  return { success: true };
}

export async function editDomain(
  id: string,
  data: { cloudflareZoneId?: string },
): Promise<ActionResult> {
  const existing = await findDomainById(id);
  if (!existing) {
    return { success: false, error: "Domain not found." };
  }
  await updateDomain(id, data);
  return { success: true };
}

export async function removeDomain(id: string): Promise<ActionResult> {
  const existing = await findDomainById(id);
  if (!existing) {
    return { success: false, error: "Domain not found." };
  }
  await deleteDomain(id);
  return { success: true };
}

export async function updateDomainDnsStatus(
  id: string,
  dnsStatus: DnsStatus,
  spf: boolean,
  dkim: boolean,
  dmarc: boolean,
): Promise<ActionResult> {
  await updateDomain(id, {
    dnsStatus,
    spfConfigured: spf,
    dkimConfigured: dkim,
    dmarcConfigured: dmarc,
  });
  return { success: true };
}
