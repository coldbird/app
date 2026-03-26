"use client";

import { useEffect, useRef } from "react";
import "quill/dist/quill.snow.css";
import type Quill from "quill";

interface SpamTestEmailEditorProps {
  readonly value: string;
  readonly onChange: (html: string) => void;
}

export function SpamTestEmailEditor({ value, onChange }: SpamTestEmailEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const quillRef = useRef<Quill | null>(null);
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  useEffect(() => {
    if (!containerRef.current || quillRef.current) return;

    void import("quill").then(({ default: QuillClass }) => {
      if (!containerRef.current || quillRef.current) return;

      const quill = new QuillClass(containerRef.current, {
        theme: "snow",
        modules: {
          toolbar: [
            [{ header: [1, 2, 3, false] }],
            ["bold", "italic", "underline"],
            ["link"],
            [{ list: "ordered" }, { list: "bullet" }],
            ["clean"],
          ],
        },
      });

      quill.root.innerHTML = value;
      quillRef.current = quill;

      quill.on("text-change", () => {
        onChangeRef.current(quill.root.innerHTML);
      });
    });
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Sync external value changes when quill is already mounted
  useEffect(() => {
    const quill = quillRef.current;
    if (!quill) return;
    if (quill.root.innerHTML !== value) {
      quill.root.innerHTML = value;
    }
  }, [value]);

  return (
    <div className="quill-wrapper rounded-md overflow-hidden [&_.ql-toolbar]:border-border [&_.ql-toolbar]:rounded-t-md [&_.ql-container]:border-border [&_.ql-container]:rounded-b-md [&_.ql-editor]:min-h-[200px] [&_.ql-editor]:text-sm">
      <div ref={containerRef} />
    </div>
  );
}
