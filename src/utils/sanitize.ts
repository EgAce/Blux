const SCRIPT_BLOCK_RE = /<script\b[^>]*>[\s\S]*?<\/script>/gi;
const HTML_TAG_RE = /<[^>]*>/g;
const CONTROL_CHARS_RE = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;

export function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(SCRIPT_BLOCK_RE, "")
    .replace(HTML_TAG_RE, "")
    .replace(CONTROL_CHARS_RE, "")
    .replace(/\r\n/g, "\n")
    .trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeSingleLine(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  const cleaned = value
    .replace(SCRIPT_BLOCK_RE, "")
    .replace(HTML_TAG_RE, "")
    .replace(CONTROL_CHARS_RE, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleaned.slice(0, maxLength);
}

export function sanitizeProofUrl(value: unknown, maxLength = 300): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(CONTROL_CHARS_RE, "").trim();
  if (!trimmed || trimmed.length > maxLength) return undefined;

  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
      return undefined;
    }
    const normalized = parsed.toString();
    return normalized.length <= maxLength ? normalized : undefined;
  } catch {
    return undefined;
  }
}

export type StorageKind = "local" | "session";

function getStorage(kind: StorageKind): Storage | null {
  try {
    if (typeof window === "undefined") return null;
    return kind === "session" ? window.sessionStorage : window.localStorage;
  } catch {
    return null;
  }
}

export function safeStorageGet(kind: StorageKind, key: string): string | null {
  try {
    const storage = getStorage(kind);
    return storage ? storage.getItem(key) : null;
  } catch {
    return null;
  }
}

export function safeStorageSet(kind: StorageKind, key: string, value: string): void {
  try {
    const storage = getStorage(kind);
    if (storage) {
      storage.setItem(key, value);
    }
  } catch {
    // Ignore quota or restricted storage errors
  }
}

export function safeStorageRemove(kind: StorageKind, key: string): void {
  try {
    const storage = getStorage(kind);
    if (storage) {
      storage.removeItem(key);
    }
  } catch {
    // Ignore restricted storage errors
  }
}
