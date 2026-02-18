"use client";

import { Skeleton } from "@/components/ui/skeleton";
import {
  ResizablePanelGroup,
  ResizablePanel,
  ResizableHandle,
} from "@/components/ui/resizable";

/**
 * 3-panel skeleton shown while the reply page loads.
 * Mimics the Outlook-style layout: Folders | Email List | Reader.
 */
export function ReplyLayoutSkeleton() {
  return (
    <div className="flex h-[calc(100vh-4rem)] flex-col">
      {/* Header skeleton */}
      <div className="flex items-center gap-3 border-b px-4 py-3">
        <Skeleton className="h-6 w-32" />
        <Skeleton className="ml-auto h-8 w-64" />
      </div>

      <ResizablePanelGroup orientation="horizontal" className="flex-1">
        {/* Folder panel skeleton */}
        <ResizablePanel defaultSize={15} minSize={10} maxSize={25}>
          <div className="flex flex-col gap-1 p-3">
            {Array.from({ length: 7 }).map((_, i) => (
              <Skeleton key={i} className="h-8 w-full" />
            ))}
          </div>
        </ResizablePanel>

        <ResizableHandle />

        {/* Email list skeleton */}
        <ResizablePanel defaultSize={35} minSize={25}>
          <div className="flex flex-col gap-0">
            <div className="border-b p-3">
              <Skeleton className="h-8 w-full" />
            </div>
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex gap-3 border-b p-3">
                <Skeleton className="h-10 w-10 shrink-0 rounded-full" />
                <div className="flex flex-1 flex-col gap-1.5">
                  <Skeleton className="h-4 w-2/3" />
                  <Skeleton className="h-3.5 w-full" />
                  <Skeleton className="h-3 w-1/2" />
                </div>
              </div>
            ))}
          </div>
        </ResizablePanel>

        <ResizableHandle />

        {/* Reader panel skeleton */}
        <ResizablePanel defaultSize={50}>
          <div className="flex flex-col gap-4 p-6">
            <Skeleton className="h-8 w-3/4" />
            <div className="flex gap-3">
              <Skeleton className="h-10 w-10 rounded-full" />
              <div className="flex flex-col gap-1">
                <Skeleton className="h-4 w-40" />
                <Skeleton className="h-3 w-24" />
              </div>
            </div>
            <Skeleton className="h-px w-full" />
            <div className="flex flex-col gap-2">
              {Array.from({ length: 8 }).map((_, i) => (
                <Skeleton key={i} className="h-4 w-full" />
              ))}
              <Skeleton className="h-4 w-2/3" />
            </div>
          </div>
        </ResizablePanel>
      </ResizablePanelGroup>
    </div>
  );
}
