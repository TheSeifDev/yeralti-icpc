export type UserRole = "admin" | "judge" | "contestant";

export interface SessionUser {
  id: string;
  email: string;
  role: UserRole;
  active: boolean;
}

export class AuthError extends Error {
  public readonly status: number;
  public readonly code: string;

  constructor(message: string, status: number, code: string) {
    super(message);
    this.name = "AuthError";
    this.status = status;
    this.code = code;
  }
}

export function requireAuthenticatedUser(user: SessionUser | null | undefined): SessionUser {
  if (!user || !user.id || !user.active) {
    throw new AuthError("Authentication required", 401, "UNAUTHENTICATED");
  }
  return user;
}

export function requireRole(
  user: SessionUser | null | undefined,
  allowedRoles: readonly UserRole[]
): SessionUser {
  const authed = requireAuthenticatedUser(user);
  if (!allowedRoles.includes(authed.role)) {
    throw new AuthError("Forbidden for current role", 403, "FORBIDDEN_ROLE");
  }
  return authed;
}
