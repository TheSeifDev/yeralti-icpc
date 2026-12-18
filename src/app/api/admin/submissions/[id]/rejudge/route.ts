import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { rejudgeSubmission } from "@/server/services/submissions";
import { uuidSchema } from "@/shared/schemas";

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole(request, ["organizer"]);
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError("INVALID_ID", 400, "Invalid submission id");
    }
    const result = await rejudgeSubmission(id, session.teamId);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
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
}
