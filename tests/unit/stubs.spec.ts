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

  it("enqueueValidation fails closed with NOT_IMPLEMENTED", async () => {
    const error = await enqueueValidation({
      problemId: "p-1",
      language: "cpp",
      code: "int main(){}",
      actorId: "organizer-1",
    }).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(AppError);
    expect((error as AppError).code).toBe("NOT_IMPLEMENTED");
    expect((error as AppError).status).toBe(501);
  });
});
