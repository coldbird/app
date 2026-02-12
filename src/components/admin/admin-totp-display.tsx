"use client";

import { useState, useEffect, useCallback } from "react";
import { IconKey, IconLoader2, IconCopy } from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { generateTotpAction } from "@/actions/admin.actions";
import { toast } from "sonner";

interface AdminTotpDisplayProps {
  readonly secret: string;
}

export function AdminTotpDisplay({ secret }: AdminTotpDisplayProps) {
  const [code, setCode] = useState<string>("");
  const [remaining, setRemaining] = useState(30);
  const [loading, setLoading] = useState(true);

  const fetchCode = useCallback(async () => {
    const result = await generateTotpAction(secret);
    if (result.success && result.data) {
      setCode(result.data.code);
      setRemaining(result.data.remainingSeconds);
    }
    setLoading(false);
  }, [secret]);

  useEffect(() => {
    fetchCode();
    const interval = setInterval(() => {
      setRemaining((prev) => {
        if (prev <= 1) {
          fetchCode();
          return 30;
        }
        return prev - 1;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [fetchCode]);

  function handleCopy() {
    navigator.clipboard.writeText(code);
    toast.success("TOTP code copied.");
  }

  if (loading) {
    return (
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <IconLoader2 className="size-4 animate-spin" />
        Generating TOTP...
      </div>
    );
  }

  const isLow = remaining <= 5;

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-4">
        <div className="flex size-10 items-center justify-center rounded-xl bg-violet-500/10">
          <IconKey className="size-5 text-violet-600 dark:text-violet-400" />
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-3xl font-bold tracking-[0.3em]">
            {code.slice(0, 3)}
          </span>
          <span className="text-xl text-muted-foreground/40">·</span>
          <span className="font-mono text-3xl font-bold tracking-[0.3em]">
            {code.slice(3)}
          </span>
        </div>
        <Button
          variant="ghost"
          size="icon"
          className="size-8"
          onClick={handleCopy}
        >
          <IconCopy className="size-4 text-muted-foreground" />
        </Button>
        <div className="ml-auto">
          <div
            className={`flex size-10 items-center justify-center rounded-full border-2 font-mono text-sm font-bold transition-colors ${
              isLow
                ? "border-red-500/50 bg-red-500/10 text-red-600 dark:text-red-400"
                : "border-muted bg-muted/30 text-muted-foreground"
            }`}
          >
            {remaining}
          </div>
        </div>
      </div>
      <Progress
        value={(remaining / 30) * 100}
        className={`h-1.5 transition-colors ${isLow ? "[&>div]:bg-red-500" : ""}`}
      />
    </div>
  );
}
