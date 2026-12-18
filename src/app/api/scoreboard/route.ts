import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { getScoreboard } from "@/server/judge/scoreboard-data";

export async function GET(request: NextRequest) {
  try {
    const session = await requireRole(request, ["contestant", "organizer"]);
    const body = await getScoreboard({ teamId: session.teamId, role: session.role });
    return NextResponse.json(body, { status: 200 });
  } catch (err) {
    if (err instanceof AppError) {
      return NextResponse.json(
        { error: { code: err.code, message: err.message } },
        { status: err.status },
      );
    }
    console.error("Scoreboard request failed", err instanceof Error ? err.name : "unknown");
    return NextResponse.json(
      { error: { code: "INTERNAL_ERROR", message: "Internal error" } },
      { status: 500 },
    );
  }
}
