import {
  BriefcaseBusiness,
  Clock,
  Building2,
  MapPinCheck,
  LayoutDashboard,
  UserRound,
  Users,
  Umbrella,
  CreditCard,
  type LucideIcon,
} from "lucide-react";

import type { Messages } from "@/lib/i18n/messages";
import { hasAnyPermission, hasAnyRole, type CompanyRole, type Permission } from "@/lib/permissions";

/**
 * Single source of truth for the app navigation. Add future modules here:
 * each item names its route, label key and (optionally) which company roles
 * or permissions see it. Pages re-check access, and the database enforces it.
 */
export interface NavItem {
  to: "/dashboard" | "/attendance" | "/shifts" | "/leave" | "/employees" | "/job-titles" | "/company" | "/profile" | "/billing";
  label: keyof Messages["nav"];
  icon: LucideIcon;
  roles?: readonly CompanyRole[];
  /** Visible when the member holds at least one of these permissions. */
  permissions?: readonly Permission[];
}

export interface NavGroup {
  label: keyof Messages["nav"];
  items: NavItem[];
}

export const EMPLOYEES_PAGE_PERMISSIONS: readonly Permission[] = [
  "employees.view",
  "requests.view",
  "invite_code.view",
  "invite_code.manage",
];

export const JOB_TITLES_PAGE_PERMISSIONS: readonly Permission[] = [
  "job_titles.view",
  "job_titles.create",
  "job_titles.edit",
  "job_titles.delete",
];

export const NAV_GROUPS: NavGroup[] = [
  {
    label: "groupMain",
    items: [
      { to: "/dashboard", label: "overview", icon: LayoutDashboard },
      // Every active member records their own attendance; other tabs check permissions.
      { to: "/attendance", label: "attendance", icon: MapPinCheck },
      // Everyone sees their own shift and requests their own leave.
      { to: "/shifts", label: "shifts", icon: Clock },
      { to: "/leave", label: "leave", icon: Umbrella },
    ],
  },
  {
    label: "groupTeam",
    items: [
      {
        to: "/employees",
        label: "employees",
        icon: Users,
        permissions: EMPLOYEES_PAGE_PERMISSIONS,
      },
      {
        to: "/job-titles",
        label: "jobTitles",
        icon: BriefcaseBusiness,
        permissions: JOB_TITLES_PAGE_PERMISSIONS,
      },
    ],
  },
  {
    label: "groupSettings",
    items: [
      { to: "/company", label: "company", icon: Building2 },
      { to: "/billing", label: "billing", icon: CreditCard, roles: ["owner"] },
      { to: "/profile", label: "profile", icon: UserRound },
    ],
  },
];

export function isNavItemVisible(
  item: NavItem,
  member: { role: CompanyRole; permissions: readonly string[] },
): boolean {
  return (
    hasAnyRole(member.role, item.roles) && hasAnyPermission(member.permissions, item.permissions)
  );
}
