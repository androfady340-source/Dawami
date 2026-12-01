import { describe, expect, it } from "vitest";

import {
  attendanceMemberLabel,
  dateInTimeZone,
  dayStatus,
  distanceMeters,
  nearestWorkLocation,
  nextAttendanceAction,
  msUntilNextMinute,
  recordDurationMinutes,
  workedMinutes,
} from "@/lib/attendance";
import { isNavItemVisible, NAV_GROUPS } from "@/lib/navigation";

const office = {
  id: "loc1",
  name: "Main office",
  latitude: 24.7136,
  longitude: 46.6753,
  radiusM: 150,
  isActive: true,
};

describe("location check", () => {
  it("measures distance in metres", () => {
    // One degree of latitude is about 111.2 km.
    const d = distanceMeters({ latitude: 24, longitude: 46 }, { latitude: 25, longitude: 46 });
    expect(Math.round(d / 100)).toBe(1112);
  });

  it("accepts a point inside the radius and refuses one outside it", () => {
    const near = { latitude: 24.7140, longitude: 46.6753 }; // ~45 m north
    const far = { latitude: 24.7236, longitude: 46.6753 }; // ~1.1 km north
    expect(nearestWorkLocation(near, [office])?.inside).toBe(true);
    expect(nearestWorkLocation(far, [office])?.inside).toBe(false);
  });

  it("ignores turned-off locations", () => {
    const near = { latitude: 24.7140, longitude: 46.6753 };
    expect(nearestWorkLocation(near, [{ ...office, isActive: false }])).toBeNull();
  });
});

describe("check-in / check-out rules", () => {
  const now = new Date("2026-11-15T14:00:00Z");
  const today = "2026-11-15";

  it("offers check-in when nothing is recorded today", () => {
    expect(nextAttendanceAction([], today, now).kind).toBe("check_in");
  });

  it("offers only check-out after checking in (no second check-in)", () => {
    const open = { workDate: today, checkInAt: "2026-11-15T06:00:00Z", checkOutAt: null };
    expect(nextAttendanceAction([open], today, now).kind).toBe("check_out");
  });

  it("allows one record per day: after checking out the day is done", () => {
    const done = {
      workDate: today,
      checkInAt: "2026-11-15T06:00:00Z",
      checkOutAt: "2026-11-15T13:30:00Z",
    };
    expect(nextAttendanceAction([done], today, now).kind).toBe("done");
    expect(workedMinutes(done, now)).toBe(450);
  });

  it("a check-in left open for more than 16 hours can no longer be checked out", () => {
    const stale = { workDate: "2026-11-14", checkInAt: "2026-11-14T06:00:00Z", checkOutAt: null };
    expect(nextAttendanceAction([stale], today, now).kind).toBe("check_in");
    expect(dayStatus(stale, now)).toBe("missing_checkout");
    // Without a check-out the worked time is unknown: it must not keep counting up.
    expect(recordDurationMinutes(stale, now)).toBeNull();
  });
});

describe("attendance day", () => {
  it("uses the company's time zone to decide the date", () => {
    const lateEvening = new Date("2026-11-15T22:30:00Z");
    expect(dateInTimeZone(lateEvening, "Asia/Riyadh")).toBe("2026-11-16");
    expect(dateInTimeZone(lateEvening, "UTC")).toBe("2026-11-15");
  });
});

describe("navigation", () => {
  it("shows Attendance to every active member, even without permissions", () => {
    const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === "/attendance")!;
    expect(isNavItemVisible(item, { role: "employee", permissions: [] })).toBe(true);
  });

  it("shows Leave to every active member, even without permissions", () => {
    const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === "/leave");
    expect(item?.to).toBe("/leave");
    if (!item) return;
    expect(isNavItemVisible(item, { role: "employee", permissions: [] })).toBe(true);
  });

  it("shows Subscription only to company owners", () => {
    const item = NAV_GROUPS.flatMap((g) => g.items).find((i) => i.to === "/billing");
    expect(item?.to).toBe("/billing");
    if (!item) return;
    expect(isNavItemVisible(item, { role: "owner", permissions: [] })).toBe(true);
    expect(isNavItemVisible(item, { role: "manager", permissions: [] })).toBe(false);
    expect(isNavItemVisible(item, { role: "employee", permissions: [] })).toBe(false);
  });
});

describe("daily attendance labels and clock", () => {
  const roles = { owner: "Company owner", manager: "Manager", employee: "Employee" };

  it("always labels the company owner as Company owner", () => {
    expect(attendanceMemberLabel({ memberRole: "owner", jobTitleName: null }, roles)).toBe(
      "Company owner",
    );
    expect(attendanceMemberLabel({ memberRole: "owner", jobTitleName: "Cashier" }, roles)).toBe(
      "Company owner",
    );
  });

  it("shows others' job title, or their role when they have none", () => {
    expect(attendanceMemberLabel({ memberRole: "employee", jobTitleName: "Cashier" }, roles)).toBe(
      "Cashier",
    );
    expect(attendanceMemberLabel({ memberRole: "employee", jobTitleName: null }, roles)).toBe(
      "Employee",
    );
    expect(attendanceMemberLabel({ memberRole: "manager", jobTitleName: null }, roles)).toBe(
      "Manager",
    );
  });

  it("ticks the clock on the next whole minute", () => {
    expect(msUntilNextMinute(new Date("2026-11-17T10:15:42.000Z"))).toBe(18_000);
    expect(msUntilNextMinute(new Date("2026-11-17T10:15:00.000Z"))).toBe(60_000);
  });
});
