import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import type { ScoreboardResponse } from "@/shared/schemas";

export async function GET(request: NextRequest) {
  try {
    await requireRole(request, ["contestant", "organizer"]);
    const body: ScoreboardResponse = { frozen: false, rows: [] };
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status },
      );
    }
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Internal error" } },
      { status: 500 },
    );
  }
}
