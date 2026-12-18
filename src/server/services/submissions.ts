import { AppError } from "@/server/errors";

export async function enqueueValidation(a: {
  problemId: string;
  language: "cpp" | "python";
  code: string;
  actorId: string;
}): Promise<{ id: string }> {
  void a;
  throw new AppError("NOT_IMPLEMENTED", 501);
}
