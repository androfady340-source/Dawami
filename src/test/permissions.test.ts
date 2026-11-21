import { describe, expect, it } from "vitest";

import { accessDestination } from "@/lib/access";
import { isNavItemVisible, NAV_GROUPS } from "@/lib/navigation";
import {
  allowedStatusChanges,
  canActOnMember,
  canAssignJobTitle,
  formatInviteCode,
  normalizeInviteCode,
} from "@/lib/permissions";

const navItem = (to: string) => NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === to)!;

describe("employee access rules", () => {
  it("only active memberships open the workspace; pending users wait", () => {
    expect(accessDestination([{ status: "pending" }])).toBe("pending");
    expect(accessDestination([{ status: "rejected" }])).toBe("onboarding");
    expect(accessDestination([{ status: "inactive" }])).toBe("onboarding");
    expect(accessDestination([{ status: "archived" }])).toBe("onboarding");
    expect(accessDestination([{ status: "pending" }, { status: "active" }])).toBe("app");
  });

  it("allows only the defined status changes", () => {
    expect(allowedStatusChanges("active")).toEqual(["inactive", "archived"]);
    expect(allowedStatusChanges("inactive")).toEqual(["active", "archived"]);
    expect(allowedStatusChanges("archived")).toEqual(["inactive"]);
    expect(allowedStatusChanges("pending")).toEqual([]);
  });
});

describe("job title permission rules", () => {
  const manager = {
    memberId: "m1",
    isOwner: false,
    permissions: ["employees.view", "employees.edit"],
  };

  it("a non-owner cannot assign a title with permissions they lack", () => {
    expect(canAssignJobTitle(manager, ["employees.view"])).toBe(true);
    expect(canAssignJobTitle(manager, ["employees.view", "job_titles.delete"])).toBe(false);
    expect(canAssignJobTitle({ isOwner: true, permissions: [] }, ["job_titles.delete"])).toBe(true);
  });

  it("nobody can act on the owner or on themselves", () => {
    const target = { memberId: "m2", role: "employee" as const, jobTitlePermissions: [] };
    expect(canActOnMember(manager, target, "employees.edit")).toBe(true);
    expect(canActOnMember(manager, { ...target, role: "owner" }, "employees.edit")).toBe(false);
    expect(canActOnMember(manager, { ...target, memberId: "m1" }, "employees.edit")).toBe(false);
    expect(canActOnMember(manager, target, "employees.archive")).toBe(false);
    expect(
      canActOnMember(
        manager,
        { ...target, jobTitlePermissions: ["invite_code.manage"] },
        "employees.edit",
      ),
    ).toBe(false);
  });
});

describe("navigation", () => {
  it("shows Employees and Job titles only to members holding a related permission", () => {
    const plain = { role: "employee" as const, permissions: [] };
    expect(isNavItemVisible(navItem("/employees"), plain)).toBe(false);
    expect(isNavItemVisible(navItem("/job-titles"), plain)).toBe(false);
    expect(
      isNavItemVisible(navItem("/employees"), { ...plain, permissions: ["requests.view"] }),
    ).toBe(true);
    expect(
      isNavItemVisible(navItem("/job-titles"), { ...plain, permissions: ["job_titles.view"] }),
    ).toBe(true);
  });
});

describe("invitation codes", () => {
  it("normalizes and formats codes", () => {
    expect(normalizeInviteCode(" abcde-fghjk ")).toBe("ABCDEFGHJK");
    expect(formatInviteCode("ABCDEFGHJK")).toBe("ABCDE-FGHJK");
  });
});
