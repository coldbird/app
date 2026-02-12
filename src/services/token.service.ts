import crypto from "crypto";
import { AUTH_TOKEN_EXPIRY_HOURS } from "@/lib/constants";

export function generateToken(): string {
  return crypto.randomUUID();
}

export function getTokenExpiry(): Date {
  return new Date(Date.now() + AUTH_TOKEN_EXPIRY_HOURS * 60 * 60 * 1000);
}

export function isTokenExpired(expires: Date): boolean {
  return new Date() > expires;
}
