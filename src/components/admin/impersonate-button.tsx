"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { generateImpersonationTokenAction } from "@/actions/admin.actions";

interface ImpersonateButtonProps {
  readonly userId: string;
}

export function ImpersonateButton({ userId }: ImpersonateButtonProps) {
  const [loading, setLoading] = useState(false);

  async function handleClick() {
    setLoading(true);
    try {
      const result = await generateImpersonationTokenAction(userId);
      if (!result.success || !result.data) {
        console.error("Impersonation failed:", result.error);
        return;
      }
      window.open(`/api/admin/impersonate?token=${result.data.token}`, "_blank");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Button
      variant="outline"
      size="sm"
      disabled={loading}
      onClick={handleClick}
      aria-label="Login as this user"
    >
      {loading ? "Loading…" : "Login as"}
    </Button>
  );
}
