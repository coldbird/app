"use server";

import { signIn, signOut } from "@/lib/auth";
import { buildEndSessionUrl, safeCallbackPath } from "@/lib/authentik-config";
import { AUTH_ROUTES } from "@/lib/constants";

/**
 * Start the Authentik OIDC flow. Redirects the browser to Authentik; the
 * `callbackUrl` form field says where to land afterwards.
 */
export async function signInWithAuthentikAction(formData: FormData): Promise<void> {
  const callbackUrl = formData.get("callbackUrl");
  await signIn("authentik", {
    redirectTo: safeCallbackPath(typeof callbackUrl === "string" ? callbackUrl : null),
  });
}

/**
 * Clear the app session and return where the browser should go next:
 * Authentik's end-session endpoint (so the next sign-in asks for credentials
 * again), or the login page when Authentik is not configured.
 */
export async function signOutAction(): Promise<string> {
  await signOut({ redirect: false });
  return buildEndSessionUrl() ?? AUTH_ROUTES.LOGIN;
}
