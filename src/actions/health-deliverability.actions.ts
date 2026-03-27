"use server";

import type { ActionResult } from "@/types";
import type { EspDeliverabilityData } from "@/types/health.types";
import { withAuthValidation } from "@/actions/helpers";
import { espDeliverabilityFilterSchema } from "@/lib/validators/health";
import { getEspDeliverabilityData } from "@/services/health-deliverability.service";

export async function getEspDeliverabilityAction(
  rawData: unknown = {},
): Promise<ActionResult<EspDeliverabilityData>> {
  return withAuthValidation(espDeliverabilityFilterSchema, rawData, async (data, userId) => {
    const filters = {
      customerId: data.customerId,
      profileId: data.profileId,
      domainId: data.domainId,
      mailboxId: data.mailboxId,
    };
    const result = await getEspDeliverabilityData(userId, filters);
    return { success: true, data: result };
  });
}
