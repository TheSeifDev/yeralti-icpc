import assert from "node:assert/strict";
import { DEFAULT_ZIP_POLICY, validateZipEntries } from "../../src/server/zip";

// ATK-02: Memory bomb / total size exceeded
const bomb = validateZipEntries([
  { name: "a.in", uncompressedSize: 8 * 1024 * 1024 },
  { name: "b.in", uncompressedSize: 8 * 1024 * 1024 },
]);
assert.equal(bomb.ok, false);
assert.ok(bomb.reasons.includes("TOTAL_SIZE_EXCEEDED"));

// ATK-03: Too many entries
const flood = validateZipEntries(
  Array.from({ length: DEFAULT_ZIP_POLICY.maxEntries + 1 }, (_, i) => ({
    name: `f_${i}.cpp`,
    uncompressedSize: 16,
  }))
);
assert.equal(flood.ok, false);
assert.ok(flood.reasons.includes("TOO_MANY_ENTRIES"));

// ATK-04/05/06: Windows traversal, drive letter, disallowed binary/script extension
const badEntries = validateZipEntries([
  { name: "..\\..\\secret.env", uncompressedSize: 32 },
  { name: "C:/windows/win.ini", uncompressedSize: 32 },
  { name: "payload.sh", uncompressedSize: 32 },
]);
assert.equal(badEntries.ok, false);
assert.ok(badEntries.reasons.some((r) => r.startsWith("PATH_TRAVERSAL:")));
assert.ok(badEntries.reasons.some((r) => r.startsWith("DISALLOWED_EXTENSION:")));

// ATK-07: Empty archive
const empty = validateZipEntries([]);
assert.equal(empty.ok, false);
assert.ok(empty.reasons.includes("EMPTY_ARCHIVE"));

console.log("ATK-02..07 archive guard checks passed");
