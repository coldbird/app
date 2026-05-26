import { z } from "zod";
import { idSchema } from "./shared";
import { DNS_RECORD_TYPES, SECURITY_LEVELS } from "@/types/dns-record.types";

// ─── DNS Record Validators ──────────────────────────────────────────────────

const editableTypes = DNS_RECORD_TYPES.filter((t) => t !== "NS");

const dnsRecordTypeSchema = z.enum(editableTypes as unknown as [string, ...string[]], {
  message: "Invalid DNS record type.",
});

export const createDnsRecordSchema = z.object({
  domainId: idSchema,
  type: dnsRecordTypeSchema,
  name: z.string().min(1, "Record name is required.").max(253),
  content: z.string().min(1, "Record content is required.").max(4096),
  ttl: z.coerce.number().int().min(1).default(1),
  proxied: z
    .union([z.boolean(), z.literal("true"), z.literal("false")])
    .transform((v) => v === true || v === "true")
    .default(false),
  priority: z.coerce.number().int().min(0).max(65535).optional(),
});

export const updateDnsRecordSchema = z.object({
  domainId: idSchema,
  recordId: z.string().min(1, "Record ID is required."),
  type: dnsRecordTypeSchema,
  name: z.string().min(1, "Record name is required.").max(253),
  content: z.string().min(1, "Record content is required.").max(4096),
  ttl: z.coerce.number().int().min(1).default(1),
  proxied: z
    .union([z.boolean(), z.literal("true"), z.literal("false")])
    .transform((v) => v === true || v === "true")
    .default(false),
  priority: z.coerce.number().int().min(0).max(65535).optional(),
});

export const deleteDnsRecordSchema = z.object({
  domainId: idSchema,
  recordId: z.string().min(1, "Record ID is required."),
});

export const verifyDnsOtpSchema = z.object({
  domainId: idSchema,
  code: z
    .string()
    .length(6, "OTP must be 6 digits.")
    .regex(/^\d{6}$/, "OTP must be 6 digits."),
});

export const setSecurityLevelSchema = z.object({
  domainId: idSchema,
  level: z.enum(SECURITY_LEVELS as unknown as [string, ...string[]], {
    message: "Invalid security level.",
  }),
});

export type CreateDnsRecordInput = z.infer<typeof createDnsRecordSchema>;
export type UpdateDnsRecordInput = z.infer<typeof updateDnsRecordSchema>;
export type DeleteDnsRecordInput = z.infer<typeof deleteDnsRecordSchema>;
export type VerifyDnsOtpInput = z.infer<typeof verifyDnsOtpSchema>;
export type SetSecurityLevelInput = z.infer<typeof setSecurityLevelSchema>;
