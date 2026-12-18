import { afterEach, describe, expect, it, vi } from "vitest";
import { requireRole } from "../../src/server/auth/guards";
import { toSafeCsv } from "../../src/server/csv";
import { AppError } from "../../src/server/errors";

function devRequest(headers: Record<string, string>) {
  return new Request("http://localhost/api/test", { headers });
}

describe("requireRole dev stub", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("rejects missing dev headers with 401", async () => {
    const error = await requireRole(devRequest({}), ["contestant"]).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(401);
  });

  it("rejects a role not in the allowed list with 403", async () => {
    const request = devRequest({ "x-dev-team": "team-1", "x-dev-role": "contestant" });
    const error = await requireRole(request, ["organizer"]).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(403);
  });

  it("returns the session for an allowed dev role", async () => {
    const request = devRequest({ "x-dev-team": "team-1", "x-dev-role": "organizer" });
    await expect(requireRole(request, ["organizer"])).resolves.toEqual({
      teamId: "team-1",
      role: "organizer",
    });
  });

  it("fails closed in production even with dev headers", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const request = devRequest({ "x-dev-team": "team-1", "x-dev-role": "organizer" });
    const error = await requireRole(request, ["organizer"]).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).status).toBe(503);
    expect((error as AppError).code).toBe("AUTH_STUB_DISABLED");
  });
});

describe("csv export", () => {
  it("neutralizes formula injection", () => {
    const csv = toSafeCsv(["team", "formula"], [["Alpha", "=cmd|'/C calc'!A0"]]);
    expect(csv.includes("\"'=cmd")).toBe(true);
  });
});
