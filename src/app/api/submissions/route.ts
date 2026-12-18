import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import {
  createSubmission,
  listForOrganizer,
  listForTeam,
} from "@/server/services/submissions";
import { createSubmissionRequestSchema } from "@/shared/schemas";

function errorResponse(error: unknown) {
  if (error instanceof AppError) {
    return NextResponse.json(
      { error: { code: error.code, message: error.message } },
      { status: error.status },
    );
  }
  return NextResponse.json(
    { error: { code: "INTERNAL_ERROR", message: "Internal error" } },
    { status: 500 },
  );
}

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(request, ["contestant", "organizer"]);
    const items =
      session.role === "organizer"
        ? await listForOrganizer()
        : await listForTeam(session.teamId);
    return NextResponse.json({ items }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const session = await requireRole(request, ["contestant"]);
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: { code: "INVALID_JSON", message: "Request body must be valid JSON" } },
        { status: 400 },
      );
    }
    const parsed = createSubmissionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_FAILED",
            message: parsed.error.issues[0]?.message ?? "Invalid body",
          },
        },
        { status: 400 },
      );
    }
    const created = await createSubmission({
      ...parsed.data,
      teamId: session.teamId,
    });
    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    return errorResponse(error);
  }
}
