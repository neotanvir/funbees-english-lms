import { Role } from "@prisma/client";

export const ROLES = {
  STUDENT: "STUDENT" as Role,
  INSTRUCTOR: "INSTRUCTOR" as Role,
  ADMIN: "ADMIN" as Role,
} as const;

export function hasRole(userRole: Role, allowedRoles: Role[]): boolean {
  if (!allowedRoles || allowedRoles.length === 0) {
    return false;
  }
  // ADMIN has access to all authorized resources
  if (userRole === "ADMIN") {
    return true;
  }
  return allowedRoles.includes(userRole);
}

export function isAdmin(role: Role): boolean {
  return role === "ADMIN";
}

export function isInstructor(role: Role): boolean {
  return role === "INSTRUCTOR" || role === "ADMIN";
}

export function isStudent(role: Role): boolean {
  return role === "STUDENT" || role === "ADMIN";
}

export class AuthorizationError extends Error {
  constructor(message = "Unauthorized: You do not have permission to perform this action.") {
    super(message);
    this.name = "AuthorizationError";
  }
}

export function assertRole(userRole: Role, allowedRoles: Role[]): void {
  if (!hasRole(userRole, allowedRoles)) {
    throw new AuthorizationError(
      `Forbidden: Required role in [${allowedRoles.join(", ")}], but user has [${userRole}].`
    );
  }
}
