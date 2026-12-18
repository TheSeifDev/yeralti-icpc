import { AppError } from "@/server/errors";

export type Session = {
  teamId: string;
  role: "contestant" | "organizer";
};

// Dev-only stub until F2 replaces it. In production it fails closed instead of trusting headers.
export async function requireRole(req: Request, roles: Session["role"][]): Promise<Session> {
  if (process.env.NODE_ENV === "production") {
    throw new AppError("AUTH_STUB_DISABLED", 503, "Development auth stub is disabled in production");
  }

  const teamId = req.headers.get("x-dev-team")?.trim() ?? "";
  const role = req.headers.get("x-dev-role")?.trim();

  if (!teamId || (role !== "contestant" && role !== "organizer")) {
    throw new AppError("UNAUTHENTICATED", 401, "Authentication required");
  }
  if (!roles.includes(role)) {
    throw new AppError("FORBIDDEN", 403, "Forbidden for current role");
  }

  return { teamId, role };
}
