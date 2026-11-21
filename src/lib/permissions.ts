/**
 * UI-side permission helpers. These decide what to show; the database
 * (RLS + security-definer functions) and server functions enforce the real rules.
 */
export type CompanyRole = "owner" | "manager" | "employee";
export type MemberStatus = "pending" | "active" | "rejected" | "inactive" | "archived";

export const COMPANY_ROLES: CompanyRole[] = ["owner", "manager", "employee"];

export const PERMISSIONS = [
  "employees.view",
  "employees.edit",
  "employees.archive",
  "requests.view",
  "requests.approve",
  "job_titles.view",
  "job_titles.create",
  "job_titles.edit",
  "job_titles.delete",
  "invite_code.view",
  "invite_code.manage",
  "attendance.view",
  "attendance.manage",
  "shifts.view",
  "shifts.manage",
  "leave.view",
  "leave.approve",
  "leave.manage",
  "payroll.view",
  "payroll.manage",
  "reports.view",
] as const;

export type Permission = (typeof PERMISSIONS)[number];

/** Permission matrix shown to owners, grouped by the company data it protects. */
export const PERMISSION_GROUPS: { resource: string; permissions: Permission[] }[] = [
  { resource: "employees", permissions: ["employees.view", "employees.edit", "employees.archive"] },
  { resource: "requests", permissions: ["requests.view", "requests.approve"] },
  {
    resource: "job_titles",
    permissions: ["job_titles.view", "job_titles.create", "job_titles.edit", "job_titles.delete"],
  },
  { resource: "invite_code", permissions: ["invite_code.view", "invite_code.manage"] },
  { resource: "attendance", permissions: ["attendance.view", "attendance.manage"] },
  { resource: "shifts", permissions: ["shifts.view", "shifts.manage"] },
  { resource: "leave", permissions: ["leave.view", "leave.approve", "leave.manage"] },
  { resource: "payroll", permissions: ["payroll.view", "payroll.manage"] },
  { resource: "reports", permissions: ["reports.view"] },
];

export function canManageCompanySettings(role: CompanyRole | null | undefined): boolean {
  return role === "owner";
}

export function hasPermission(
  permissions: readonly string[] | null | undefined,
  permission: Permission,
): boolean {
  return !!permissions && permissions.includes(permission);
}

export function hasAnyPermission(
  permissions: readonly string[] | null | undefined,
  required: readonly Permission[] | undefined,
): boolean {
  if (!required || required.length === 0) return true;
  return required.some((p) => hasPermission(permissions, p));
}

/**
 * Mirrors the database rule: a non-owner may only assign (or act on someone holding)
 * a job title whose permissions are all ones they hold themselves.
 */
export function canAssignJobTitle(
  actor: { isOwner: boolean; permissions: readonly string[] },
  titlePermissions: readonly string[],
): boolean {
  if (actor.isOwner) return true;
  return titlePermissions.every((p) => actor.permissions.includes(p));
}

/**
 * Mirrors the database's authorize_member_action: the actor holds the permission, is not
 * acting on themselves or on the owner, and (unless owner) the target's job title carries
 * no permission the actor lacks.
 */
export function canActOnMember(
  actor: { memberId: string; isOwner: boolean; permissions: readonly string[] },
  target: { memberId: string; role: CompanyRole; jobTitlePermissions: readonly string[] },
  permission: Permission,
): boolean {
  if (!hasPermission(actor.permissions, permission)) return false;
  if (target.memberId === actor.memberId || target.role === "owner") return false;
  return canAssignJobTitle(actor, target.jobTitlePermissions);
}

/** Allowed employee status changes; anything else is rejected by the database too. */
export function allowedStatusChanges(status: MemberStatus): MemberStatus[] {
  switch (status) {
    case "active":
      return ["inactive", "archived"];
    case "inactive":
      return ["active", "archived"];
    case "archived":
      return ["inactive"];
    default:
      return [];
  }
}

/** Display format for invitation codes: ABCDE-FGHJK. */
export function formatInviteCode(code: string): string {
  return code.length === 10 ? `${code.slice(0, 5)}-${code.slice(5)}` : code;
}

export function normalizeInviteCode(input: string): string {
  return input.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
}

export function hasAnyRole(
  role: CompanyRole | null | undefined,
  allowed: readonly CompanyRole[] | undefined,
): boolean {
  if (!allowed || allowed.length === 0) return true;
  return role != null && allowed.includes(role);
}
