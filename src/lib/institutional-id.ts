import { Role } from "@prisma/client";

/**
 * Formats an official institutional ID for students, instructors, and administrators.
 * Format:
 *   - Students:    FB-STU-2026-XXXX
 *   - Instructors: FB-INST-2026-XXXX
 *   - Admins:      FB-ADM-2026-XXXX
 */
export function formatInstitutionalId(role: Role, id: string, createdAt: Date | string): string {
  const parsedDate = new Date(createdAt);
  const year = isNaN(parsedDate.getFullYear()) ? new Date().getFullYear() : parsedDate.getFullYear();
  const cleanId = id.replace(/[^a-zA-Z0-9]/g, "");
  const shortCode = (cleanId.slice(-4) || "0001").toUpperCase();

  const prefix =
    role === "STUDENT"
      ? "FB-STU"
      : role === "INSTRUCTOR"
      ? "FB-INST"
      : "FB-ADM";

  return `${prefix}-${year}-${shortCode}`;
}
