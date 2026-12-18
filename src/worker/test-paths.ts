import path from "node:path";

export function resolveTestPath(dataDir: string, storedPath: string): string | null {
  if (!storedPath || storedPath.includes("\0") || storedPath.includes("\\0")) {
    return null;
  }
  const root = path.resolve(dataDir);
  const resolved = path.isAbsolute(storedPath)
    ? path.resolve(storedPath)
    : path.resolve(root, storedPath);
  const relative = path.relative(root, resolved);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) {
    return null;
  }
  return resolved;
}
