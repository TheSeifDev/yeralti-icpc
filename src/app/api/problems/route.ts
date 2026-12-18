import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { listContestantProblems } from "@/server/judge/contestant-problems";

export async function GET(request: NextRequest) {
  try {
    await requireRole(request, ["contestant", "organizer"]);
    const items = await listContestantProblems();
    return NextResponse.json({ items }, { status: 200 });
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
