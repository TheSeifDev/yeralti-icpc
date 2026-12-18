import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { createSubmissionRequestSchema } from "@/shared/schemas";

function errorJson(code: string, message: string, status: number) {
  return NextResponse.json({ error: { code, message } }, { status });
}

export async function GET(request: NextRequest) {
  try {
    await requireRole(request, ["contestant"]);
    return NextResponse.json({ items: [] }, { status: 200 });
  } catch (err) {
    if (err instanceof AppError) return errorJson(err.code, err.message, err.status);
    return errorJson("INTERNAL_ERROR", "Internal error", 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    await requireRole(request, ["contestant"]);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return errorJson("INVALID_JSON", "Request body must be valid JSON", 400);
    }
    const parsed = createSubmissionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return errorJson("VALIDATION_FAILED", parsed.error.issues[0]?.message ?? "Invalid body", 400);
    }
    throw new AppError("NOT_IMPLEMENTED", 501, "Submission service is implemented in S4");
  } catch (err) {
    if (err instanceof AppError) return errorJson(err.code, err.message, err.status);
    return errorJson("INTERNAL_ERROR", "Internal error", 500);
  }
}
