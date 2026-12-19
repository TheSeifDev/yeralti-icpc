import { NextResponse, type NextRequest } from "next/server";
import { enqueueValidation, listSubmissions } from "@/server/services/submissions";
import { parseCreateSubmissionInput } from "@/shared/schemas";

export async function GET(request: NextRequest) {
  const teamId = request.nextUrl.searchParams.get("teamId") ?? undefined;
  return NextResponse.json({ items: listSubmissions(teamId) }, { status: 200 });
}

export async function POST(request: NextRequest) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "INVALID_JSON" }, { status: 400 });
  }

  const parsed = parseCreateSubmissionInput(body);
  if (!parsed.ok || !parsed.data) {
    return NextResponse.json({ error: "VALIDATION_FAILED", details: parsed.errors }, { status: 400 });
  }

  try {
    const result = await enqueueValidation({
      contestId: parsed.data.contestId,
      problemId: parsed.data.problemCode,
      problemCode: parsed.data.problemCode,
      teamId: parsed.data.teamId,
      language: parsed.data.language,
      code: parsed.data.sourceCode,
      actorId: request.headers.get("x-user-id") ?? "api-actor",
      idempotencyKey: request.headers.get("idempotency-key") ?? undefined,
      timeLimitMs: parsed.data.timeLimitMs,
      memoryLimitMb: parsed.data.memoryLimitMb,
    });
    return NextResponse.json({ accepted: true, deduplicated: result.deduplicated, submission: result.job }, { status: result.deduplicated ? 200 : 201 });
  } catch (error) {
    if (error instanceof Error && "status" in error) {
      const status = typeof error.status === "number" ? error.status : 400;
      return NextResponse.json({ error: error instanceof Error ? error.message : "SUBMISSION_FAILED" }, { status });
    }
    return NextResponse.json({ error: "SUBMISSION_FAILED" }, { status: 500 });
  }
}
