import { z } from "zod";

// ─── Customer Validators ────────────────────────────────────────────────────

export const createCustomerSchema = z.object({
  name: z.string().min(1, "Name is required.").max(200),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().max(30).optional().or(z.literal("")),
  primaryDomain: z.string().max(253).optional().or(z.literal("")),
  notes: z.string().max(2000).optional().or(z.literal("")),
});

export const updateCustomerSchema = z.object({
  id: z.string().min(1),
  name: z.string().min(1, "Name is required.").max(200),
  email: z.string().email("Please enter a valid email address."),
  phone: z.string().max(30).optional().or(z.literal("")),
  primaryDomain: z.string().max(253).optional().or(z.literal("")),
  notes: z.string().max(2000).optional().or(z.literal("")),
  status: z.enum(["ACTIVE", "INACTIVE"]),
});

// ─── Domain Validators ──────────────────────────────────────────────────────

export const createDomainSchema = z.object({
  name: z
    .string()
    .min(1, "Domain name is required.")
    .max(253)
    .regex(
      /^[a-zA-Z0-9][a-zA-Z0-9-]{0,61}[a-zA-Z0-9](?:\.[a-zA-Z]{2,})+$/,
      "Please enter a valid domain name (e.g. example.com).",
    ),
  customerId: z.string().min(1, "Customer is required."),
});

export const updateDomainSchema = z.object({
  id: z.string().min(1),
  cloudflareZoneId: z.string().max(100).optional().or(z.literal("")),
});

// ─── Virtual Profile Validators ─────────────────────────────────────────────

export const createVirtualProfileSchema = z.object({
  firstName: z.string().min(1, "First name is required.").max(100),
  lastName: z.string().min(1, "Last name is required.").max(100),
  photoUrl: z.string().url("Please enter a valid URL.").optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  age: z.coerce.number().int().min(18).max(99).optional(),
  customerId: z.string().min(1, "Customer is required."),
});

export const updateVirtualProfileSchema = z.object({
  id: z.string().min(1),
  firstName: z.string().min(1, "First name is required.").max(100),
  lastName: z.string().min(1, "Last name is required.").max(100),
  photoUrl: z.string().url("Please enter a valid URL.").optional().or(z.literal("")),
  gender: z.enum(["MALE", "FEMALE", "OTHER"]).optional(),
  age: z.coerce.number().int().min(18).max(99).optional(),
});

// ─── Mailbox Validators ─────────────────────────────────────────────────────

const smtpFields = z.object({
  smtpHost: z.string().min(1, "SMTP host is required."),
  smtpPort: z.coerce.number().int().min(1).max(65535),
  smtpUsername: z.string().min(1, "SMTP username is required."),
  smtpPassword: z.string().min(1, "SMTP password is required."),
});

export const createMailboxSchema = z
  .object({
    emailAddress: z.string().email("Please enter a valid email address."),
    provider: z.enum(["GSUITE", "MICROSOFT365", "SMTP"]),
    domainId: z.string().min(1, "Domain is required."),
    virtualProfileId: z.string().min(1, "Virtual profile is required."),
    smtpHost: z.string().optional().or(z.literal("")),
    smtpPort: z.coerce.number().int().min(1).max(65535).optional(),
    smtpUsername: z.string().optional().or(z.literal("")),
    smtpPassword: z.string().optional().or(z.literal("")),
  })
  .superRefine((data, ctx) => {
    if (data.provider === "SMTP") {
      const result = smtpFields.safeParse(data);
      if (!result.success) {
        for (const issue of result.error.issues) {
          ctx.addIssue({
            code: "custom",
            path: issue.path,
            message: issue.message,
          });
        }
      }
    }
  });

export const updateMailboxStatusSchema = z.object({
  id: z.string().min(1),
  status: z.enum(["PENDING", "CREATED", "ACTIVE", "WARMING", "PAUSED", "DISABLED"]),
});

export const updateMailboxInstantlySchema = z.object({
  id: z.string().min(1),
  instantlyLinked: z.boolean(),
});

export type CreateCustomerInput = z.infer<typeof createCustomerSchema>;
export type UpdateCustomerInput = z.infer<typeof updateCustomerSchema>;
export type CreateDomainInput = z.infer<typeof createDomainSchema>;
export type UpdateDomainInput = z.infer<typeof updateDomainSchema>;
export type CreateVirtualProfileInput = z.infer<typeof createVirtualProfileSchema>;
export type UpdateVirtualProfileInput = z.infer<typeof updateVirtualProfileSchema>;
export type CreateMailboxInput = z.infer<typeof createMailboxSchema>;
export type UpdateMailboxStatusInput = z.infer<typeof updateMailboxStatusSchema>;
export type UpdateMailboxInstantlyInput = z.infer<typeof updateMailboxInstantlySchema>;
