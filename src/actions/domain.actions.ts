"use server";

import type { ActionResult } from "@/types";
import {
  createDomainSchema,
  updateDomainSchema,
} from "@/lib/validators/domain";
import {
  listDomains,
  getDomain,
  addDomain,
  editDomain,
  removeDomain,
} from "@/services/domain.service";
import { verifyDomainDns } from "@/services/cloudflare.service";
import { withValidation } from "@/actions/helpers";

export async function listDomainsAction(): Promise<ActionResult<unknown>> {
  return listDomains();
}

export async function getDomainAction(id: string): Promise<ActionResult<unknown>> {
  return getDomain(id);
}

export async function createDomainAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    customerId: formData.get("customerId"),
  };

  return withValidation(createDomainSchema, raw, (data) => addDomain(data));
}

export async function updateDomainAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    cloudflareZoneId: formData.get("cloudflareZoneId"),
  };

  return withValidation(updateDomainSchema, raw, (data) =>
    editDomain(data.id, {
      cloudflareZoneId: data.cloudflareZoneId || undefined,
    }),
  );
}

export async function deleteDomainAction(id: string): Promise<ActionResult> {
  return removeDomain(id);
}

export async function verifyDomainDnsAction(domainId: string): Promise<ActionResult> {
  return verifyDomainDns(domainId);
}
