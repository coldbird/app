"use server";

import type { ActionResult } from "@/types";
import {
  createDomainProviderSchema,
  updateDomainProviderSchema,
} from "@/lib/validators/domain-provider";
import {
  addDomainProvider,
  editDomainProvider,
  removeDomainProvider,
  revalidateDomainProvider,
} from "@/services/domain-provider.service";
import { withAuth, withAuthValidation } from "@/actions/helpers";

export async function createDomainProviderAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    name: formData.get("name"),
    type: formData.get("type"),
    apiKey: formData.get("apiKey"),
    apiSecret: formData.get("apiSecret"),
  };

  return withAuthValidation(createDomainProviderSchema, raw, (data, userId) =>
    addDomainProvider(userId, data),
  );
}

export async function updateDomainProviderAction(
  _prev: ActionResult,
  formData: FormData,
): Promise<ActionResult> {
  const raw = {
    id: formData.get("id"),
    name: formData.get("name") || undefined,
    apiKey: formData.get("apiKey") || undefined,
    apiSecret: formData.get("apiSecret") || undefined,
  };

  return withAuthValidation(updateDomainProviderSchema, raw, (data, userId) =>
    editDomainProvider(data.id, userId, {
      name: data.name,
      apiKey: data.apiKey,
      apiSecret: data.apiSecret,
    }),
  );
}

export async function deleteDomainProviderAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => removeDomainProvider(id, userId));
}

export async function revalidateDomainProviderAction(id: string): Promise<ActionResult> {
  return withAuth((userId) => revalidateDomainProvider(id, userId));
}
