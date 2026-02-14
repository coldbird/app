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
import { findVerifiableDomains, findResumableDomains } from "@/repositories/domain.repository";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function listDomainsAction(): Promise<ActionResult<unknown>> {
  return withAuth((userId) => listDomains(userId));
}

export async function getDomainAction(id: string): Promise<ActionResult<unknown>> {
  return withAuth((userId) => getDomain(id, userId));
}

export async function createDomainAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    customerId: formData.get("customerId"),
  };

  return withAuthValidation(createDomainSchema, raw, (data, userId) =>
    addDomain(userId, data),
  );
}

export async function updateDomainAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    cloudflareZoneId: formData.get("cloudflareZoneId"),
  };

  return withAuthValidation(updateDomainSchema, raw, (data, userId) =>
    editDomain(data.id, userId, {
      cloudflareZoneId: data.cloudflareZoneId || undefined,
    }),
  );
}

export async function deleteDomainAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeDomain(id, userId));
}

export async function verifyDomainDnsAction(domainId: string): Promise<ActionResult> {
  return verifyDomainDns(domainId);
}

export async function getVerifiableDomainsAction(): Promise<
  ActionResult<{ id: string; name: string }[]>
> {
  return withAuth(async (userId) => {
    const data = await findVerifiableDomains(userId);
    return { success: true, data };
  });
}

export async function getResumableDomainsAction(): Promise<
  ActionResult<{ id: string; name: string; assignedNameservers: string[] }[]>
> {
  return withAuth(async (userId) => {
    const data = await findResumableDomains(userId);
    return { success: true, data };
  });
}
