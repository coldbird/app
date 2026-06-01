/** Client-side CSV download helper — handles single files and ZIP bundles. */

export interface DownloadFile {
  readonly filename: string;
  readonly contentBase64: string;
}

function base64ToBlob(base64: string, mimeType: string): Blob {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

function triggerDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = "none";
  document.body.appendChild(anchor);
  anchor.click();
  // Cleanup after a tick
  setTimeout(() => {
    URL.revokeObjectURL(url);
    anchor.remove();
  }, 100);
}

export async function downloadExportFiles(
  files: readonly DownloadFile[],
  baseName: string,
): Promise<void> {
  if (files.length === 0) return;

  if (files.length === 1) {
    const blob = base64ToBlob(files[0].contentBase64, "text/csv;charset=utf-8");
    triggerDownload(blob, files[0].filename);
    return;
  }

  // Multiple files → build ZIP
  const { default: JSZip } = await import("jszip");
  const zip = new JSZip();

  for (const file of files) {
    const binary = atob(file.contentBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    zip.file(file.filename, bytes);
  }

  const zipBlob = await zip.generateAsync({ type: "blob" });
  triggerDownload(zipBlob, `${baseName}.zip`);
}
