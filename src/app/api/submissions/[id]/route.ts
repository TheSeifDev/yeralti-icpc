import { NextResponse, type NextRequest } from "next/server";
import { requireRole } from "@/server/auth/guards";
import { AppError } from "@/server/errors";
import { getForOrganizer, getForOwner } from "@/server/services/submissions";
import { uuidSchema } from "@/shared/schemas";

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

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const session = await requireRole(request, ["contestant", "organizer"]);
    const { id } = await params;
    if (!uuidSchema.safeParse(id).success) {
      return errorResponse(new AppError("INVALID_ID", 400, "Invalid submission id"));
    }
    const submission =
      session.role === "organizer"
        ? await getForOrganizer(id)
        : await getForOwner(id, session.teamId);
    return NextResponse.json({ submission }, { status: 200 });
  } catch (error) {
    return errorResponse(error);
  }
}
