/**
 * Attendance rules shared by the UI. The database (record_attendance) is the
 * authority; these mirror it so the page can show the right button and hints.
 */

/** GPS readings less precise than this are refused (same limit as the database). */
export const MAX_GPS_ACCURACY_M = 100;
/** A check-in stays open for check-out this long (same window as the database). */
export const OPEN_WINDOW_HOURS = 16;
export const MIN_RADIUS_M = 25;
export const MAX_RADIUS_M = 5000;
export const DEFAULT_RADIUS_M = 150;

export interface AttendanceTimes {
  workDate: string;
  checkInAt: string;
  checkOutAt: string | null;
}

export interface WorkLocationPoint {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusM: number;
  isActive: boolean;
}

/** Great-circle distance in metres (same formula as the database). */
export function distanceMeters(
  a: { latitude: number; longitude: number },
  b: { latitude: number; longitude: number },
): number {
  const R = 6371008.8;
  const rad = (d: number) => (d * Math.PI) / 180;
  const dLat = rad(b.latitude - a.latitude);
  const dLng = rad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(rad(a.latitude)) * Math.cos(rad(b.latitude)) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

/** The active location the point is best placed in (smallest distance beyond its radius). */
export function nearestWorkLocation(
  point: { latitude: number; longitude: number },
  locations: readonly WorkLocationPoint[],
): { location: WorkLocationPoint; distanceM: number; inside: boolean } | null {
  let best: { location: WorkLocationPoint; distanceM: number; inside: boolean } | null = null;
  for (const location of locations) {
    if (!location.isActive) continue;
    const distanceM = distanceMeters(point, location);
    if (!best || distanceM - location.radiusM < best.distanceM - best.location.radiusM) {
      best = { location, distanceM, inside: distanceM <= location.radiusM };
    }
  }
  return best;
}

/** Calendar date (YYYY-MM-DD) of an instant in a time zone. */
export function dateInTimeZone(instant: Date, timeZone: string): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(instant);
  const get = (type: string) => parts.find((p) => p.type === type)?.value ?? "";
  return `${get("year")}-${get("month")}-${get("day")}`;
}

function isOpen(record: AttendanceTimes, now: Date): boolean {
  return (
    record.checkOutAt === null &&
    now.getTime() - new Date(record.checkInAt).getTime() < OPEN_WINDOW_HOURS * 3_600_000
  );
}

export type NextAction =
  | { kind: "check_in" }
  | { kind: "check_out"; record: AttendanceTimes }
  | { kind: "done"; record: AttendanceTimes };

/**
 * What the employee can do now: check out of an open check-in, otherwise check in
 * unless today already has a record (one record per day).
 */
export function nextAttendanceAction(
  records: readonly AttendanceTimes[],
  today: string,
  now: Date,
): NextAction {
  const open = records
    .filter((r) => isOpen(r, now))
    .sort((a, b) => b.checkInAt.localeCompare(a.checkInAt))[0];
  if (open) return { kind: "check_out", record: open };
  const todays = records.find((r) => r.workDate === today);
  if (todays) return { kind: "done", record: todays };
  return { kind: "check_in" };
}

export type DayStatus = "absent" | "checked_in" | "completed" | "missing_checkout";

export function dayStatus(record: AttendanceTimes | null, now: Date): DayStatus {
  if (!record) return "absent";
  if (record.checkOutAt) return "completed";
  return isOpen(record, now) ? "checked_in" : "missing_checkout";
}

/** Whole minutes between check-in and check-out (or now, while still checked in). */
export function workedMinutes(record: AttendanceTimes, now: Date): number {
  const end = record.checkOutAt ? new Date(record.checkOutAt) : now;
  return Math.max(0, Math.floor((end.getTime() - new Date(record.checkInAt).getTime()) / 60_000));
}

/**
 * Duration shown on a record: worked time once checked out or while still checked in;
 * null when the person never checked out, so the time does not keep growing.
 */
export function recordDurationMinutes(record: AttendanceTimes, now: Date): number | null {
  return dayStatus(record, now) === "missing_checkout" ? null : workedMinutes(record, now);
}

export function mapUrl(latitude: number, longitude: number): string {
  const lat = latitude.toFixed(6);
  const lng = longitude.toFixed(6);
  return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=18/${lat}/${lng}`;
}

/**
 * What the daily records show under a person's name: the owner is always
 * "Company owner"; others show their job title, or their role when they have none.
 */
export function attendanceMemberLabel(
  member: { memberRole: "owner" | "manager" | "employee"; jobTitleName: string | null },
  roles: { owner: string; manager: string; employee: string },
): string {
  if (member.memberRole === "owner") return roles.owner;
  return member.jobTitleName?.trim() || roles[member.memberRole];
}

/** Milliseconds until the next whole minute, so a minute clock never lags. */
export function msUntilNextMinute(now: Date): number {
  return 60_000 - (now.getTime() % 60_000);
}
