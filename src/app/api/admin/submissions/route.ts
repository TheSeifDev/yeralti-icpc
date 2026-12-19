import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireRole, type SessionUser, type UserRole } from "@/server/auth/guards";

function readSession(_request: NextRequest): SessionUser | null {
  // Client-controlled identity headers cannot establish an admin session.
  return null;
}

export async function GET(request: NextRequest) {
  try {
    requireRole(readSession(request), ["admin", "judge"]);
    return NextResponse.json({ items: [] }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
