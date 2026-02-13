import { z } from "zod";
import { idSchema } from "./shared";

// ─── Domain Provider Validators ─────────────────────────────────────────────

export const createDomainProviderSchema = z.object({
  name: z.string().min(1, "Name is required.").max(100),
  type: z.enum(["GODADDY"]),
  apiKey: z.string().min(10, "API key must be at least 10 characters."),
  apiSecret: z.string().min(10, "API secret must be at least 10 characters."),
});

export const updateDomainProviderSchema = z.object({
  id: idSchema,
  name: z.string().min(1).max(100).optional(),
  apiKey: z.string().min(10).optional(),
  apiSecret: z.string().min(10).optional(),
});

export type CreateDomainProviderInput = z.infer<typeof createDomainProviderSchema>;
export type UpdateDomainProviderInput = z.infer<typeof updateDomainProviderSchema>;
