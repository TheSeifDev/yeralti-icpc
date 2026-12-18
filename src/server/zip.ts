export interface ZipEntryMeta {
  name: string;
  uncompressedSize: number;
  isDirectory?: boolean;
}

export interface ZipValidationPolicy {
  maxEntries: number;
  maxTotalUncompressedBytes: number;
  maxSingleEntryBytes: number;
  allowedExtensions: readonly string[];
}

export const DEFAULT_ZIP_POLICY: ZipValidationPolicy = {
  maxEntries: 64,
  maxTotalUncompressedBytes: 10 * 1024 * 1024,
  maxSingleEntryBytes: 2 * 1024 * 1024,
  allowedExtensions: [".cpp", ".cc", ".cxx", ".c", ".py", ".rs", ".go", ".java", ".txt", ".in", ".ans"],
};

export interface ZipValidationResult {
  ok: boolean;
  reasons: string[];
}

function hasPathTraversal(entryName: string): boolean {
  const normalized = entryName.replace(/\\/g, "/");
  if (normalized.startsWith("/") || /^[A-Za-z]:/.test(normalized)) {
    return true;
  }
  return normalized.split("/").some((segment) => segment === "..");
}

function hasAllowedExtension(entryName: string, allowed: readonly string[]): boolean {
  const lower = entryName.toLowerCase();
  return allowed.some((ext) => lower.endsWith(ext));
}

export function validateZipEntries(
  entries: readonly ZipEntryMeta[],
  policy: ZipValidationPolicy = DEFAULT_ZIP_POLICY
): ZipValidationResult {
  const reasons: string[] = [];

  if (entries.length === 0) {
    reasons.push("EMPTY_ARCHIVE");
  }
  if (entries.length > policy.maxEntries) {
    reasons.push("TOO_MANY_ENTRIES");
  }

  let totalBytes = 0;
  for (const entry of entries) {
    if (hasPathTraversal(entry.name)) {
      reasons.push(`PATH_TRAVERSAL:${entry.name}`);
      continue;
    }
    if (entry.uncompressedSize < 0 || entry.uncompressedSize > policy.maxSingleEntryBytes) {
      reasons.push(`ENTRY_SIZE_EXCEEDED:${entry.name}`);
    }
    totalBytes += Math.max(0, entry.uncompressedSize);

    if (!entry.isDirectory && !hasAllowedExtension(entry.name, policy.allowedExtensions)) {
      reasons.push(`DISALLOWED_EXTENSION:${entry.name}`);
    }
  }

  if (totalBytes > policy.maxTotalUncompressedBytes) {
    reasons.push("TOTAL_SIZE_EXCEEDED");
  }

  return { ok: reasons.length === 0, reasons };
}
