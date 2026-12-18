import { AppError } from "@/server/errors";

export type Session = { teamId: string; role: "contestant" | "organizer" };

export async function requireRole(
  req: Request,
  roles: Session["role"][],
): Promise<Session> {
  if (process.env.NODE_ENV === "production") {
    throw new AppError("AUTH_STUB_DISABLED", 503);
  }

  const teamId = req.headers.get("x-dev-team");
  const role = req.headers.get("x-dev-role");
  if (!teamId || (role !== "contestant" && role !== "organizer")) {
    throw new AppError("UNAUTHORIZED", 401);
  }
  if (!roles.includes(role)) {
    throw new AppError("FORBIDDEN", 403);
  }

  return { teamId, role };
}
