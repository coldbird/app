"use client";

import { useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

interface OtherInputProps {
  readonly visible: boolean;
  readonly value: string;
  readonly onChange: (value: string) => void;
  readonly placeholder: string;
  readonly onSubmit?: () => void;
}

export function OtherInput({ visible, value, onChange, placeholder, onSubmit }: OtherInputProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    /* v8 ignore start -- focus only when visible */
    if (visible) {
      const timer = setTimeout(() => inputRef.current?.focus(), 100);
      return () => clearTimeout(timer);
    }
    /* v8 ignore stop */
  }, [visible]);

  return (
    <div
      className={cn(
        "overflow-hidden transition-all duration-300 ease-in-out",
        visible ? "mt-3 max-h-20 opacity-100" : "max-h-0 opacity-0",
      )}
    >
      <Input
        ref={inputRef}
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full"
        onKeyDown={(e) => {
          if (e.key === "Enter" && value.trim() && onSubmit) {
            onSubmit();
          }
        }}
      />
    </div>
  );
}
