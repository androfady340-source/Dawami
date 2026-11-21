import { useActiveCompany } from "@/lib/active-company";
import { hasAnyPermission, hasPermission, type Permission } from "@/lib/permissions";

/** What the signed-in member may do in the active company (UI only; the database enforces). */
export function useCompanyAccess() {
  const { active } = useActiveCompany();
  return {
    companyId: active.companyId,
    memberId: active.memberId,
    isOwner: active.role === "owner",
    permissions: active.permissions,
    can: (permission: Permission) => hasPermission(active.permissions, permission),
    /** True when the member holds at least one of the permissions. */
    canAny: (permissions: readonly Permission[]) =>
      permissions.length > 0 && hasAnyPermission(active.permissions, permissions),
  };
}

export type CompanyAccess = ReturnType<typeof useCompanyAccess>;
