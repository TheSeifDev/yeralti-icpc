import { NextResponse, type NextRequest } from "next/server";
import { AuthError, requireAuthenticatedUser, type SessionUser } from "@/server/auth/guards";

function readSessionFromRequest(request: NextRequest): SessionUser | null {
  // Client-controlled x-user-* headers are never an authentication source.
  // Wire a signed HttpOnly/database session resolver before enabling this route.
  void request;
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
