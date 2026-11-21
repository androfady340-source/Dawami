import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appError } from "@/lib/app-errors";
import { dateInTimeZone, MAX_RADIUS_M, MIN_RADIUS_M } from "@/lib/attendance";
import { requireCompanyPermission } from "@/lib/authz";
import type { CompanyRole, MemberStatus } from "@/lib/permissions";

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);

export interface AttendanceRecord {
  id: string;
  workDate: string;
  checkInAt: string;
  checkInLatitude: number;
  checkInLongitude: number;
  checkInAccuracyM: number | null;
  checkInDistanceM: number;
  checkInLocationName: string | null;
  checkOutAt: string | null;
  checkOutLatitude: number | null;
  checkOutLongitude: number | null;
  checkOutAccuracyM: number | null;
  checkOutDistanceM: number | null;
  checkOutLocationName: string | null;
}

export interface WorkLocation {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  radiusM: number;
  isActive: boolean;
}

export interface MyAttendance {
  timezone: string;
  /** Today's calendar date in the company's time zone. */
  today: string;
  serverNow: string;
  records: AttendanceRecord[];
  locations: WorkLocation[];
}

type RecordRow = {
  id: string;
  work_date: string;
  check_in_at: string;
  check_in_latitude: number;
  check_in_longitude: number;
  check_in_accuracy_m: number | null;
  check_in_distance_m: number;
  check_in_location_name: string | null;
  check_out_at: string | null;
  check_out_latitude: number | null;
  check_out_longitude: number | null;
  check_out_accuracy_m: number | null;
  check_out_distance_m: number | null;
  check_out_location_name: string | null;
};

function toRecord(r: RecordRow): AttendanceRecord {
  return {
    id: r.id,
    workDate: r.work_date,
    checkInAt: r.check_in_at,
    checkInLatitude: r.check_in_latitude,
    checkInLongitude: r.check_in_longitude,
    checkInAccuracyM: r.check_in_accuracy_m,
    checkInDistanceM: r.check_in_distance_m,
    checkInLocationName: r.check_in_location_name,
    checkOutAt: r.check_out_at,
    checkOutLatitude: r.check_out_latitude,
    checkOutLongitude: r.check_out_longitude,
    checkOutAccuracyM: r.check_out_accuracy_m,
    checkOutDistanceM: r.check_out_distance_m,
    checkOutLocationName: r.check_out_location_name,
  };
}

const RECORD_COLUMNS =
  "id, work_date, check_in_at, check_in_latitude, check_in_longitude, check_in_accuracy_m, check_in_distance_m, check_in_location_name, check_out_at, check_out_latitude, check_out_longitude, check_out_accuracy_m, check_out_distance_m, check_out_location_name";

/** The caller's own attendance in a company (last 31 days) and the company's work locations. */
export const getMyAttendance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) => z.object({ companyId: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<MyAttendance> => {
    const { supabase, userId } = context;
    const since = new Date(Date.now() - 31 * 86_400_000).toISOString().slice(0, 10);
    const [settingsRes, recordsRes, locationsRes] = await Promise.all([
      supabase
        .from("company_settings")
        .select("timezone")
        .eq("company_id", data.companyId)
        .maybeSingle(),
      supabase
        .from("attendance_records")
        .select(RECORD_COLUMNS)
        .eq("company_id", data.companyId)
        .eq("user_id", userId)
        .gte("work_date", since)
        .order("check_in_at", { ascending: false })
        .limit(40),
      supabase
        .from("company_work_locations")
        .select("id, name, latitude, longitude, radius_m, is_active")
        .eq("company_id", data.companyId)
        .order("created_at"),
    ]);
    if (settingsRes.error || recordsRes.error || locationsRes.error) {
      console.error("getMyAttendance failed", settingsRes.error, recordsRes.error, locationsRes.error);
      throw new Error("ATTENDANCE_LOAD_FAILED");
    }
    const timezone = settingsRes.data?.timezone ?? "Asia/Riyadh";
    const now = new Date();
    return {
      timezone,
      today: dateInTimeZone(now, timezone),
      serverNow: now.toISOString(),
      records: (recordsRes.data ?? []).map(toRecord),
      locations: (locationsRes.data ?? []).map((l) => ({
        id: l.id,
        name: l.name,
        latitude: l.latitude,
        longitude: l.longitude,
        radiusM: l.radius_m,
        isActive: l.is_active,
      })),
    };
  });

/** Check in or out. The database verifies the employee, the day's state and the GPS position. */
export const recordAttendance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      companyId: string;
      action: "check_in" | "check_out";
      latitude: number;
      longitude: number;
      accuracyM: number;
    }) =>
      z
        .object({
          companyId: uuid,
          action: z.enum(["check_in", "check_out"]),
          latitude: z.number().finite().min(-90).max(90),
          longitude: z.number().finite().min(-180).max(180),
          accuracyM: z.number().finite().min(0).max(100_000),
        })
        .parse(input),
  )
  .handler(async ({ data, context }): Promise<AttendanceRecord> => {
    const { data: row, error } = await context.supabase.rpc("record_attendance", {
      _company_id: data.companyId,
      _action: data.action,
      _latitude: data.latitude,
      _longitude: data.longitude,
      _accuracy_m: data.accuracyM,
    });
    if (error || !row) {
      if (error && !/^[A-Z_]+$/.test(error.message)) console.error("recordAttendance failed", error);
      throw appError(error, "ATTENDANCE_FAILED");
    }
    return toRecord(row as RecordRow);
  });

export interface DailyAttendanceRow {
  memberId: string;
  fullName: string | null;
  avatarUrl: string | null;
  jobTitleName: string | null;
  memberRole: CompanyRole;
  memberStatus: MemberStatus;
  record: AttendanceRecord | null;
}

/** Everyone's attendance for one day (attendance.view; checked again in the database). */
export const listDailyAttendance = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; date: string }) =>
    z.object({ companyId: uuid, date: isoDate }).parse(input),
  )
  .handler(async ({ data, context }): Promise<DailyAttendanceRow[]> => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "attendance.view");
    const { data: rows, error } = await supabase.rpc("list_daily_attendance", {
      _company_id: data.companyId,
      _date: data.date,
    });
    if (error) throw appError(error, "ATTENDANCE_LOAD_FAILED");
    return (rows ?? []).map((r) => ({
      memberId: r.member_id,
      fullName: r.full_name ?? null,
      avatarUrl: r.avatar_url ?? null,
      jobTitleName: r.job_title_name ?? null,
      memberRole: r.member_role,
      memberStatus: r.member_status,
      record: r.record_id
        ? toRecord({
            id: r.record_id,
            work_date: data.date,
            check_in_at: r.check_in_at,
            check_in_latitude: r.check_in_latitude,
            check_in_longitude: r.check_in_longitude,
            check_in_accuracy_m: r.check_in_accuracy_m ?? null,
            check_in_distance_m: r.check_in_distance_m,
            check_in_location_name: r.check_in_location_name ?? null,
            check_out_at: r.check_out_at ?? null,
            check_out_latitude: r.check_out_latitude ?? null,
            check_out_longitude: r.check_out_longitude ?? null,
            check_out_accuracy_m: r.check_out_accuracy_m ?? null,
            check_out_distance_m: r.check_out_distance_m ?? null,
            check_out_location_name: r.check_out_location_name ?? null,
          })
        : null,
    }));
  });

const locationSchema = z.object({
  companyId: uuid,
  locationId: uuid.nullable(),
  name: z.string().trim().min(2).max(80),
  latitude: z.number().finite().min(-90).max(90),
  longitude: z.number().finite().min(-180).max(180),
  radiusM: z.number().int().min(MIN_RADIUS_M).max(MAX_RADIUS_M),
  isActive: z.boolean(),
});

export const saveWorkLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof locationSchema>) => locationSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "attendance.manage");
    const { data: id, error } = await supabase.rpc("save_work_location", {
      _company_id: data.companyId,
      // Nullable SQL arg: null creates a new location.
      _location_id: data.locationId as string,
      _name: data.name,
      _latitude: data.latitude,
      _longitude: data.longitude,
      _radius_m: data.radiusM,
      _is_active: data.isActive,
    });
    if (error || !id) throw appError(error, "WORK_LOCATION_SAVE_FAILED");
    return { id };
  });

export const deleteWorkLocation = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; locationId: string }) =>
    z.object({ companyId: uuid, locationId: uuid }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "attendance.manage");
    const { error } = await supabase.rpc("delete_work_location", {
      _location_id: data.locationId,
    });
    if (error) throw appError(error, "WORK_LOCATION_DELETE_FAILED");
    return { ok: true as const };
  });
