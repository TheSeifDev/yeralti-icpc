import { NextResponse, type NextRequest } from "next/server";

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/") && MUTATING_METHODS.has(request.method)) {
    const origin = request.headers.get("origin");
    const referer = request.headers.get("referer");
    const host = request.headers.get("host");
    if (!host || (!origin && !referer)) {
      return NextResponse.json({ error: "CSRF_ORIGIN_REQUIRED" }, { status: 403 });
    }
    try {
      const source = origin ?? referer;
      const sourceHost = new URL(source).host;
      if (sourceHost !== host) {
        return NextResponse.json({ error: "CSRF_ORIGIN_MISMATCH" }, { status: 403 });
      }
    } catch {
      return NextResponse.json({ error: "INVALID_ORIGIN_HEADER" }, { status: 403 });
    }
  }

  const response = NextResponse.next();
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("X-Content-Type-Options", "nosniff");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("Permissions-Policy", "camera=(), microphone=(), geolocation=()");
  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
