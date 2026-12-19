import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireAuthenticatedUser, type SessionUser } from "@/server/auth/guards";

function readSessionFromRequest(_request: NextRequest): SessionUser | null {
  // Never derive identity or role from client-controlled x-user-* headers.
  // The database-backed, signed HttpOnly session resolver must be wired here
  // before this endpoint is enabled in production.
  return null;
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
