import type { Role } from "@/shared/schemas";

export interface SeedUser {
  id: string;
  email: string;
  role: Role;
  displayName: string;
  active: boolean;
}

export const CORE_SEED_USERS: readonly SeedUser[] = [
  {
    id: "usr_admin_01",
    email: "admin@yeralti.local",
    role: "organizer",
    displayName: "Contest Admin",
    active: true,
  },
  {
    id: "usr_judge_01",
    email: "judge@yeralti.local",
    role: "organizer",
    displayName: "Lead Judge",
    active: true,
  },
  {
    id: "usr_contestant_01",
    email: "team01@yeralti.local",
    role: "contestant",
    displayName: "Team Alpha",
    active: true,
  },
];
