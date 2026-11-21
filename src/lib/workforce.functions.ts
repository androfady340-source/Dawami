import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

const uuid = z.string().uuid();
const isoDate = z.string().regex(/^\d{4}-\d{2}-\d{2}$/);
const hhmm = z.string().regex(/^\d{2}:\d{2}$/);
// Nullable database arguments are typed as plain strings/numbers by the generator.
const NULL = null as unknown as string;
const NULL_NUM = null as unknown as number;

/** Pass known database error codes (UPPER_SNAKE) through to the UI; hide everything else. */
function fail(error: { message?: string } | null, fallback: string): Error {
  const msg = error?.message?.trim() ?? "";
  if (/^[A-Z_]+$/.test(msg)) return new Error(msg);
  console.error(fallback, error);
  return new Error(fallback);
}

const companyInput = (input: { companyId: string }) => z.object({ companyId: uuid }).parse(input);

// ---------- Shifts ----------
export interface Shift {
  id: string;
  name: string;
  startTime: string;
  endTime: string;
  workDays: number[];
  graceMinutes: number;
  isActive: boolean;
}
export interface RosterRow {
  memberId: string;
  userId: string;
  fullName: string | null;
  jobTitleName: string | null;
  memberRole: "owner" | "manager" | "employee";
  shiftId: string | null;
  shiftName: string | null;
}

export const getShifts = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator(companyInput)
  .handler(async ({ data, context }): Promise<{ shifts: Shift[]; roster: RosterRow[] }> => {
    const { supabase } = context;
    const [s, r] = await Promise.all([
      supabase
        .from("company_shifts")
        .select("id, name, start_time, end_time, work_days, grace_minutes, is_active")
        .eq("company_id", data.companyId)
        .order("created_at"),
      supabase.rpc("list_shift_roster", { _company_id: data.companyId }),
    ]);
    if (s.error) throw fail(s.error, "SHIFTS_LOAD_FAILED");
    if (r.error) throw fail(r.error, "SHIFTS_LOAD_FAILED");
    return {
      shifts: (s.data ?? []).map((x) => ({
        id: x.id,
        name: x.name,
        startTime: x.start_time.slice(0, 5),
        endTime: x.end_time.slice(0, 5),
        workDays: x.work_days as number[],
        graceMinutes: x.grace_minutes,
        isActive: x.is_active,
      })),
      roster: (r.data ?? []).map((x) => ({
        memberId: x.member_id,
        userId: x.user_id,
        fullName: x.full_name ?? null,
        jobTitleName: x.job_title_name ?? null,
        memberRole: x.member_role,
        shiftId: x.shift_id ?? null,
        shiftName: x.shift_name ?? null,
      })),
    };
  });

export const saveShift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {
    companyId: string; shiftId: string | null; name: string; startTime: string; endTime: string;
    workDays: number[]; graceMinutes: number; isActive: boolean;
  }) =>
    z.object({
      companyId: uuid,
      shiftId: uuid.nullable(),
      name: z.string().trim().min(1).max(80),
      startTime: hhmm,
      endTime: hhmm,
      workDays: z.array(z.number().int().min(0).max(6)).min(1).max(7),
      graceMinutes: z.number().int().min(0).max(240),
      isActive: z.boolean(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("save_shift", {
      _company_id: data.companyId,
      _shift_id: data.shiftId ?? NULL,
      _name: data.name,
      _start_time: data.startTime,
      _end_time: data.endTime,
      _work_days: data.workDays,
      _grace_minutes: data.graceMinutes,
      _is_active: data.isActive,
    });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });

export const deleteShift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { shiftId: string }) => z.object({ shiftId: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("delete_shift", { _shift_id: data.shiftId });
    if (error) throw fail(error, "DELETE_FAILED");
    return { ok: true };
  });

export const assignShift = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; memberIds: string[]; shiftId: string | null }) =>
    z.object({ companyId: uuid, memberIds: z.array(uuid).min(1).max(500), shiftId: uuid.nullable() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("assign_shift", {
      _company_id: data.companyId,
      _member_ids: data.memberIds,
      _shift_id: data.shiftId ?? NULL,
    });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });

// ---------- Leave ----------
export type LeaveStatus = "pending" | "approved" | "rejected" | "cancelled";
export interface LeaveType { id: string; name: string; annualDays: number | null; isPaid: boolean; isActive: boolean }
export interface LeaveBalance {
  memberId: string; fullName: string | null; leaveTypeId: string; leaveTypeName: string;
  allowanceDays: number | null; isCustom: boolean; usedDays: number; pendingDays: number;
}
export interface LeaveRequest {
  id: string; memberId: string; fullName: string | null; leaveTypeName: string; isPaid: boolean;
  startDate: string; endDate: string; days: number; reason: string | null; status: LeaveStatus;
  decidedByName: string | null; decisionNote: string | null; createdAt: string;
}

export const getLeave = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; year: number }) =>
    z.object({ companyId: uuid, year: z.number().int().min(2000).max(2100) }).parse(input),
  )
  .handler(async ({ data, context }): Promise<{ types: LeaveType[]; balances: LeaveBalance[]; requests: LeaveRequest[] }> => {
    const { supabase } = context;
    const [ty, ba, rq] = await Promise.all([
      supabase.from("leave_types").select("id, name, annual_days, is_paid, is_active").eq("company_id", data.companyId).order("created_at"),
      supabase.rpc("list_leave_balances", { _company_id: data.companyId, _year: data.year }),
      supabase.rpc("list_leave_requests", { _company_id: data.companyId, _mine: false, _status: NULL as never }),
    ]);
    for (const r of [ty, ba, rq]) if (r.error) throw fail(r.error, "LEAVE_LOAD_FAILED");
    return {
      types: (ty.data ?? []).map((x) => ({
        id: x.id, name: x.name, annualDays: x.annual_days == null ? null : Number(x.annual_days), isPaid: x.is_paid, isActive: x.is_active,
      })),
      balances: (ba.data ?? []).map((x) => ({
        memberId: x.member_id, fullName: x.full_name ?? null, leaveTypeId: x.leave_type_id, leaveTypeName: x.leave_type_name,
        allowanceDays: x.allowance_days == null ? null : Number(x.allowance_days), isCustom: x.is_custom,
        usedDays: Number(x.used_days ?? 0), pendingDays: Number(x.pending_days ?? 0),
      })),
      requests: (rq.data ?? []).map((x) => ({
        id: x.id, memberId: x.member_id, fullName: x.full_name ?? null, leaveTypeName: x.leave_type_name, isPaid: x.is_paid,
        startDate: x.start_date, endDate: x.end_date, days: Number(x.days), reason: x.reason ?? null, status: x.status,
        decidedByName: x.decided_by_name ?? null, decisionNote: x.decision_note ?? null, createdAt: x.created_at,
      })),
    };
  });

export const saveLeaveType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; leaveTypeId: string | null; name: string; annualDays: number | null; isPaid: boolean; isActive: boolean }) =>
    z.object({
      companyId: uuid, leaveTypeId: uuid.nullable(), name: z.string().trim().min(1).max(80),
      annualDays: z.number().min(0).max(366).nullable(), isPaid: z.boolean(), isActive: z.boolean(),
    }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("save_leave_type", {
      _company_id: data.companyId, _leave_type_id: data.leaveTypeId ?? NULL, _name: data.name,
      _annual_days: data.annualDays ?? NULL_NUM, _is_paid: data.isPaid, _is_active: data.isActive,
    });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });

export const deleteLeaveType = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { leaveTypeId: string }) => z.object({ leaveTypeId: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("delete_leave_type", { _leave_type_id: data.leaveTypeId });
    if (error) throw fail(error, "DELETE_FAILED");
    return { ok: true };
  });

export const setLeaveBalance = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { memberId: string; leaveTypeId: string; year: number; allowanceDays: number | null }) =>
    z.object({ memberId: uuid, leaveTypeId: uuid, year: z.number().int().min(2000).max(2100), allowanceDays: z.number().min(0).max(366).nullable() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("set_leave_balance", {
      _member_id: data.memberId, _leave_type_id: data.leaveTypeId, _year: data.year, _allowance_days: data.allowanceDays ?? NULL_NUM,
    });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });

export const requestLeave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; leaveTypeId: string; start: string; end: string; reason: string }) =>
    z.object({ companyId: uuid, leaveTypeId: uuid, start: isoDate, end: isoDate, reason: z.string().trim().max(500) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("request_leave", {
      _company_id: data.companyId, _leave_type_id: data.leaveTypeId, _start: data.start, _end: data.end, _reason: data.reason,
    });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });

export const decideLeave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { requestId: string; approve: boolean; note: string }) =>
    z.object({ requestId: uuid, approve: z.boolean(), note: z.string().trim().max(500) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("decide_leave_request", { _request_id: data.requestId, _approve: data.approve, _note: data.note });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });

export const cancelLeave = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { requestId: string }) => z.object({ requestId: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { error } = await context.supabase.rpc("cancel_leave_request", { _request_id: data.requestId });
    if (error) throw fail(error, "SAVE_FAILED");
    return { ok: true };
  });
