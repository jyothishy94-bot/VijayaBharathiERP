export interface SaveFileToDeviceInput {
  base64Data: string;
  fileName: string;
  mimeType: string;
}

export interface SaveFileToDeviceResult {
  method: "android" | "browser";
  fileName: string;
}

interface AndroidDownloaderBridge {
  saveBase64File: (base64Data: string, fileName: string, mimeType: string) => void;
}

export function bytesToBase64(bytes: Uint8Array): string {
  let binary = "";
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function textToBase64(text: string): string {
  const bytes = new TextEncoder().encode(text);
  return bytesToBase64(bytes);
}

function stripDataUrlPrefix(raw: string): string {
  const trimmed = String(raw || "").trim();
  if (trimmed.startsWith("data:")) {
    const commaIdx = trimmed.indexOf(",");
    if (commaIdx >= 0) {
      return trimmed.slice(commaIdx + 1);
    }
  }
  return trimmed;
}

function base64ToUint8Array(base64: string): Uint8Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

export async function saveFileToDevice({
  base64Data,
  fileName,
  mimeType,
}: SaveFileToDeviceInput): Promise<SaveFileToDeviceResult> {
  const cleanBase64 = stripDataUrlPrefix(base64Data);
  const safeName = fileName.trim() || "VBHS_Document";
  const safeMime = mimeType.trim() || "application/octet-stream";

  if (typeof window !== "undefined") {
    const win = window as unknown as {
      AndroidDownloader?: AndroidDownloaderBridge;
    };
    if (
      win.AndroidDownloader &&
      typeof win.AndroidDownloader.saveBase64File === "function"
    ) {
      win.AndroidDownloader.saveBase64File(cleanBase64, safeName, safeMime);
      return { method: "android", fileName: safeName };
    }
  }

  const bytes = base64ToUint8Array(cleanBase64);
  const blob = new Blob([bytes as unknown as BlobPart], { type: safeMime });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = safeName;
  link.style.display = "none";
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1500);

  return { method: "browser", fileName: safeName };
}
