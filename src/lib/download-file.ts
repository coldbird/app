"use client";

export async function downloadFileATag(filePath: string, name?: string): Promise<void> {
  const segments = filePath.split("/");
  const fileName = name ?? (segments[segments.length - 1].split("?")[0] || "download");

  try {
    const response = await fetch(filePath);
    const blob = await response.blob();
    const blobUrl = URL.createObjectURL(blob);

    const link = document.createElement("a");
    link.href = blobUrl;
    link.download = fileName;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(blobUrl);
  } catch (_error: unknown) {
    // Fallback: open in new tab
    window.open(filePath, "_blank");
  }
}