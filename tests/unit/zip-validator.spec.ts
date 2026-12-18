import assert from "node:assert/strict";
import { validateZipEntries } from "../../src/server/zip";

const dirAndCode = validateZipEntries([
  { name: "src/", uncompressedSize: 0, isDirectory: true },
  { name: "src/main.cpp", uncompressedSize: 2048 },
  { name: "tests/sample.ans", uncompressedSize: 128 },
]);
assert.equal(dirAndCode.ok, true);

const negativeSize = validateZipEntries([
  { name: "bad.txt", uncompressedSize: -1 },
]);
assert.equal(negativeSize.ok, false);
assert.ok(negativeSize.reasons.includes("ENTRY_SIZE_EXCEEDED:bad.txt"));

console.log("UNIT-ZIP passed");
