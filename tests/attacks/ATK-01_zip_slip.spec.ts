import assert from "node:assert/strict";
import { validateZipEntries } from "../../src/server/zip";

const traversalResult = validateZipEntries([
  { name: "../../etc/passwd", uncompressedSize: 128 },
  { name: "sol.cpp", uncompressedSize: 512 },
]);
assert.equal(traversalResult.ok, false, "Zip slip entry must be rejected");
assert.ok(traversalResult.reasons.some((r) => r.startsWith("PATH_TRAVERSAL:")));

const oversizedResult = validateZipEntries([
  { name: "huge.in", uncompressedSize: 50 * 1024 * 1024 },
]);
assert.equal(oversizedResult.ok, false, "Oversized archive entry must be rejected");

const validResult = validateZipEntries([
  { name: "solution.cpp", uncompressedSize: 1024 },
  { name: "sample.in", uncompressedSize: 64 },
]);
assert.equal(validResult.ok, true, "Valid contest files should pass");

console.log("ATK-01_zip_slip passed");
