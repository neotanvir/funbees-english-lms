/**
 * Database reachability probe for the test suites.
 *
 * Several suites used to pass only because authorization and admin writes
 * failed open: with no database, the fallback branches reported success and the
 * assertions were satisfied by behaviour that was itself the defect. Those
 * branches now fail closed, so a suite has to know which environment it is in
 * and assert accordingly — success when the database is up, an explicit refusal
 * when it is not.
 */

import { prisma } from "../src/lib/prisma";

let cached: boolean | null = null;

export async function isDatabaseReachable(): Promise<boolean> {
  if (cached !== null) {
    return cached;
  }
  try {
    await prisma.$queryRaw`SELECT 1`;
    cached = true;
  } catch {
    cached = false;
  }
  return cached;
}

/** Prints a one-line banner so a green run states which mode it proved. */
export async function announceDatabaseMode(): Promise<boolean> {
  const up = await isDatabaseReachable();
  console.log(
    up
      ? "  [db] database reachable - asserting success paths"
      : "  [db] database unreachable - asserting fail-closed refusals"
  );
  return up;
}
