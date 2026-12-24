"use client";

import { useCallback, useState } from "react";
import { signOutAction } from "@/actions/auth.actions";

/**
 * Signs the user out of the app and Authentik. Uses a full-page navigation so
 * the browser leaves for Authentik's end-session endpoint with cleared cookies.
 */
export function useSignOut(): { readonly signOut: () => Promise<void>; readonly isPending: boolean } {
  const [isPending, setIsPending] = useState(false);

  const signOut = useCallback(async (): Promise<void> => {
    setIsPending(true);
    try {
      window.location.assign(await signOutAction());
    } catch {
      setIsPending(false);
    }
  }, []);

  return { signOut, isPending };
}
