import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireAuthenticatedUser, type SessionUser } from "@/server/auth/guards";

function readSessionFromRequest(request: NextRequest): SessionUser | null {
  const id = request.headers.get("x-user-id")?.trim();
  const email = request.headers.get("x-user-email")?.trim();
  const roleHeader = request.headers.get("x-user-role")?.trim();

  if (!id || !email) return null;
  if (roleHeader !== "admin" && roleHeader !== "judge" && roleHeader !== "contestant") {
    return null;
  }

  return { id, email, role: roleHeader, active: true };
}

export async function GET(request: NextRequest) {
  try {
    const user = requireAuthenticatedUser(readSessionFromRequest(request));
    return NextResponse.json({ authenticated: true, user }, { status: 200 });
  } catch (err) {
    if (err instanceof AuthError) {
      return NextResponse.json({ error: err.code }, { status: err.status });
    }
    return NextResponse.json({ error: "INTERNAL_ERROR" }, { status: 500 });
  }
}
