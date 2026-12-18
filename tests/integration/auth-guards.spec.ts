import assert from "node:assert/strict";
import { AuthError, requireAuthenticatedUser, requireRole } from "../../src/server/auth/guards";
import { toSafeCsv } from "../../src/server/csv";

assert.throws(
  () => requireAuthenticatedUser(null),
  (err: unknown) => err instanceof AuthError && err.status === 401
);

assert.throws(
  () =>
    requireRole(
      { id: "u1", email: "t@yeralti.local", role: "contestant", active: true },
      ["admin"]
    ),
  (err: unknown) => err instanceof AuthError && err.status === 403
);

const admin = requireRole(
  { id: "a1", email: "admin@yeralti.local", role: "admin", active: true },
  ["admin", "judge"]
);
assert.equal(admin.id, "a1");

const csv = toSafeCsv(["team", "formula"], [["Alpha", "=cmd|'/C calc'!A0"]]);
assert.ok(csv.includes("\"'=cmd"), "CSV formula injection must be neutralized");

console.log("auth-guards integration check passed");
