import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { getContestantProblem } from "@/server/judge/contestant-problems";
import { uuidSchema } from "@/shared/schemas";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    await requireRole(request, ["contestant", "organizer"]);
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) {
      throw new AppError("INVALID_ID", 400, "Invalid problem id");
    }
    const problem = await getContestantProblem(id);
    return NextResponse.json({ problem }, { status: 200 });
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
