import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireRole, type SessionUser, type UserRole } from "@/server/auth/guards";

function readSession(request: NextRequest): SessionUser | null {
  const id = request.headers.get("x-user-id")?.trim();
  const email = request.headers.get("x-user-email")?.trim();
  const role = request.headers.get("x-user-role")?.trim() as UserRole | undefined;
  if (!id || !email || !role) return null;
  if (role !== "admin" && role !== "judge" && role !== "contestant") return null;
  return { id, email, role, active: true };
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
