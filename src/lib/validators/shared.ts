import { z } from "zod";

// ─── Shared Zod Fragments ──────────────────────────────────────────────────
// Compose these into domain-specific schemas to avoid duplication.

export const emailSchema = z.string().email("Please enter a valid email address.");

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
