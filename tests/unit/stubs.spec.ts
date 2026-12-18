import { describe, expect, it } from "vitest";
import { notify } from "../../src/server/notify/n8n";
import { enqueueValidation } from "../../src/server/services/submissions";
import { analyzeSubmission } from "../../src/server/similarity/index";
import { AppError } from "../../src/server/errors";

describe("stub contracts", () => {
  it("analyzeSubmission never throws", async () => {
    await expect(analyzeSubmission("sub-1")).resolves.toBeUndefined();
  });

  it("notify never throws", async () => {
    await expect(notify("alert_created", { alertId: "a-1" })).resolves.toBeUndefined();
  });

  it("enqueueValidation rejects a malformed actor id before touching storage", async () => {
    const error = await enqueueValidation({
      problemId: "00000000-0000-4000-8000-000000000002",
      language: "cpp",
      code: "int main(){}",
      actorId: "organizer-1",
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe("UNAUTHENTICATED");
    expect((error as AppError).status).toBe(401);
  });
});
