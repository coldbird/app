"use server";

import { signOut } from "@/lib/auth";
import { AUTH_ROUTES } from "@/lib/constants";

export async function signOutAction(): Promise<void> {
  await signOut({ redirectTo: AUTH_ROUTES.LOGIN });
}
