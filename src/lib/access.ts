import type { MemberStatus } from "@/lib/permissions";

/** Where a signed-in user belongs, based on the status of their company memberships. */
export type AccessDestination = "app" | "pending" | "onboarding";

/**
 * Only ACTIVE memberships open the company workspace. A user with no active
 * membership but a pending request waits for approval; everyone else
 * (no membership, rejected, inactive, archived) goes to onboarding.
 */
export function accessDestination(
  memberships: readonly { status: MemberStatus }[],
): AccessDestination {
  if (memberships.some((m) => m.status === "active")) return "app";
  if (memberships.some((m) => m.status === "pending")) return "pending";
  return "onboarding";
}

export function activeMemberships<T extends { status: MemberStatus }>(
  memberships: readonly T[],
): T[] {
  return memberships.filter((m) => m.status === "active");
}
