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

function extractFieldErrors(issues: { path: PropertyKey[]; message: string }[]): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of issues) {
    const field = issue.path[0]?.toString();
    if (field) {
      fieldErrors[field] = fieldErrors[field] || [];
      fieldErrors[field].push(issue.message);
    }
  }
  return fieldErrors;
}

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

  const parsed = createDomainSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return addDomain(parsed.data);
}

export async function updateDomainAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    cloudflareZoneId: formData.get("cloudflareZoneId"),
  };

  const parsed = updateDomainSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, error: "Validation failed.", fieldErrors: extractFieldErrors(parsed.error.issues) };
  }

  return editDomain(parsed.data.id, {
    cloudflareZoneId: parsed.data.cloudflareZoneId || undefined,
  });
}

export async function deleteDomainAction(id: string): Promise<ActionResult> {
  return removeDomain(id);
}

export async function verifyDomainDnsAction(domainId: string): Promise<ActionResult> {
  return verifyDomainDns(domainId);
}
