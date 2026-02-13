import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import crypto from "crypto";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

/** Extract initials from a full name (e.g. "John Doe" → "JD") */
export function getInitials(name: string): string {
  return name
    .split(" ")
    .filter(Boolean)
    .map((part) => part[0] ?? "")
    .join("")
    .toUpperCase()
    .slice(0, 2);
}

/** Generate a cryptographically secure random password */
export function generateSecurePassword(length = 14): string {
  const charset = "abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789!@#$%";
  const randomBytes = crypto.randomBytes(length);
  let password = "";
  for (let i = 0; i < length; i++) {
    password += charset.charAt(randomBytes[i] % charset.length);
  }
  return password;
}

/**
 * Convert a string to lowercase ASCII with underscores (non-ASCII stripped).
 * e.g. "John Doe" → "john_doe", "José García" → "jos_garca"
 */
export function toAsciiUnderscore(input: string): string {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "") // strip diacritics
    .replace(/[^a-zA-Z0-9\s]/g, "") // remove non-alphanumeric
    .trim()
    .replace(/\s+/g, "_")
    .toLowerCase() || "unknown";
}

/**
 * Recursively replaces Date with string in a type,
 * matching what JSON.parse(JSON.stringify(...)) actually does.
 */
type Serialized<T> =
  T extends Date
    ? string
    : T extends Array<infer U>
      ? Serialized<U>[]
      : T extends object
        ? { [K in keyof T]: Serialized<T[K]> }
        : T;

/**
 * Safely serialize Prisma objects for client components.
 * Strips non-serializable Date/Decimal fields to plain JSON strings.
 */
export function serializeForClient<T>(data: T): Serialized<T> {
  return JSON.parse(JSON.stringify(data)) as Serialized<T>;
}
