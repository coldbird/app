import { z } from "zod";

// ─── Shared Zod Fragments ──────────────────────────────────────────────────
// Compose these into domain-specific schemas to avoid duplication.

export const emailSchema = z.email("Please enter a valid email address.").transform((v) => v.toLowerCase());

export const idSchema = z.string().min(1);

export const passwordSchema = z
  .string()
  .min(8, "Password must be at least 8 characters.")
  .regex(/[A-Z]/, "Password must contain at least one uppercase letter.")
  .regex(/[a-z]/, "Password must contain at least one lowercase letter.")
  .regex(/[0-9]/, "Password must contain at least one number.");

export const confirmPasswordSchema = z.string().min(1, "Please confirm your password.");

export const optionalString = (max: number) =>
  z.string().max(max).optional().or(z.literal(""));

/** Strip protocol (http(s)://) and trailing slash from domain strings. */
const stripProtocol = (v: string) =>
  v.replace(/^https?:\/\//i, "").replace(/\/+$/, "");

export const domainSchema = (max: number) =>
  z.string().min(1, "Primary domain is required.").max(max).transform(stripProtocol);

export const optionalDomainSchema = (max: number) =>
  z.string().max(max).optional().or(z.literal("")).transform((v) =>
    v ? stripProtocol(v) : v,
  );
