import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appError } from "@/lib/app-errors";
import { requireCompanyPermission } from "@/lib/authz";
import type { CompanyRole, MemberStatus } from "@/lib/permissions";

const uuid = z.string().uuid();

export interface CompanyPerson {
  memberId: string;
  userId: string;
  fullName: string | null;
  email: string | null;
  avatarUrl: string | null;
  role: CompanyRole;
  status: MemberStatus;
  jobTitleId: string | null;
  jobTitleName: string | null;
  employeeNumber: string | null;
  phone: string | null;
  hireDate: string | null;
  requestedAt: string | null;
  decidedAt: string | null;
  statusChangedAt: string;
  createdAt: string;
}

export interface MemberEvent {
  id: string;
  event:
    | "requested"
    | "approved"
    | "rejected"
    | "updated"
    | "job_title_changed"
    | "deactivated"
    | "reactivated"
    | "archived"
    | "restored";
  actorName: string | null;
  createdAt: string;
}

/** Employees and/or registration requests the caller is allowed to see (checked in the database). */
export const listCompanyPeople = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) => z.object({ companyId: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<CompanyPerson[]> => {
    const { data: rows, error } = await context.supabase.rpc("list_company_people", {
      _company_id: data.companyId,
    });
    if (error) throw appError(error, "PEOPLE_LOAD_FAILED");
    return (rows ?? []).map((r) => ({
      memberId: r.member_id,
      userId: r.user_id,
      fullName: r.full_name ?? null,
      email: r.email ?? null,
      avatarUrl: r.avatar_url ?? null,
      role: r.role,
      status: r.status,
      jobTitleId: r.job_title_id ?? null,
      jobTitleName: r.job_title_name ?? null,
      employeeNumber: r.employee_number ?? null,
      phone: r.phone ?? null,
      hireDate: r.hire_date ?? null,
      requestedAt: r.requested_at ?? null,
      decidedAt: r.decided_at ?? null,
      statusChangedAt: r.status_changed_at,
      createdAt: r.created_at,
    }));
  });

/** History of one membership (RLS: employees.view or requests.view in that company). */
export const listMemberEvents = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; memberId: string }) =>
    z.object({ companyId: uuid, memberId: uuid }).parse(input),
  )
  .handler(async ({ data, context }): Promise<MemberEvent[]> => {
    const { supabase } = context;
    const { data: rows, error } = await supabase
      .from("company_member_events")
      .select("id, event, actor_id, created_at")
      .eq("company_id", data.companyId)
      .eq("member_id", data.memberId)
      .order("created_at", { ascending: false })
      .limit(50);
    if (error) throw appError(error, "EVENTS_LOAD_FAILED");

    const actorIds = [...new Set((rows ?? []).flatMap((r) => (r.actor_id ? [r.actor_id] : [])))];
    const names = new Map<string, string | null>();
    if (actorIds.length > 0) {
      const { data: profiles } = await supabase
        .from("profiles")
        .select("id, full_name")
        .in("id", actorIds);
      for (const p of profiles ?? []) names.set(p.id, p.full_name);
    }

    return (rows ?? []).map((r) => ({
      id: r.id,
      event: r.event,
      actorName: r.actor_id ? (names.get(r.actor_id) ?? null) : null,
      createdAt: r.created_at,
    }));
  });

export const decideJoinRequest = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { companyId: string; memberId: string; approve: boolean; jobTitleId: string | null }) =>
      z
        .object({
          companyId: uuid,
          memberId: uuid,
          approve: z.boolean(),
          jobTitleId: uuid.nullable(),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "requests.approve");
    const { error } = await supabase.rpc("decide_join_request", {
      _member_id: data.memberId,
      _approve: data.approve,
      ...(data.approve && data.jobTitleId ? { _job_title_id: data.jobTitleId } : {}),
    });
    if (error) throw appError(error, "DECISION_FAILED");
    return { ok: true as const };
  });

export const updateEmployee = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      companyId: string;
      memberId: string;
      employeeNumber: string | null;
      phone: string | null;
      hireDate: string | null;
      jobTitleId: string | null;
    }) =>
      z
        .object({
          companyId: uuid,
          memberId: uuid,
          employeeNumber: z.string().trim().max(40).nullable(),
          phone: z
            .string()
            .trim()
            .max(40)
            .regex(/^[0-9+()\-\s]*$/)
            .nullable(),
          hireDate: z
            .string()
            .regex(/^\d{4}-\d{2}-\d{2}$/)
            .nullable(),
          jobTitleId: uuid.nullable(),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "employees.edit");
    const { error } = await supabase.rpc("update_employee", {
      _member_id: data.memberId,
      _employee_number: data.employeeNumber ?? "",
      _phone: data.phone ?? "",
      // Nullable SQL args: the generated types require a value, so cast nulls through.
      _hire_date: data.hireDate as string,
      _job_title_id: data.jobTitleId as string,
    });
    if (error) throw appError(error, "EMPLOYEE_UPDATE_FAILED");
    return { ok: true as const };
  });

export const setEmployeeStatus = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { companyId: string; memberId: string; status: "active" | "inactive" | "archived" }) =>
      z
        .object({
          companyId: uuid,
          memberId: uuid,
          status: z.enum(["active", "inactive", "archived"]),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "employees.archive");
    const { error } = await supabase.rpc("set_employee_status", {
      _member_id: data.memberId,
      _status: data.status,
    });
    if (error) throw appError(error, "STATUS_UPDATE_FAILED");
    return { ok: true as const };
  });

// ---------- Invitation code ----------

export interface InviteCode {
  code: string;
  isActive: boolean;
  updatedAt: string;
}

export const getInviteCode = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) => z.object({ companyId: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<InviteCode | null> => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "invite_code.view").catch(
      async (err: unknown) => {
        // Managers of the code may view it too.
        await requireCompanyPermission(supabase, userId, data.companyId, "invite_code.manage");
        void err;
      },
    );
    const { data: row, error } = await supabase
      .from("company_invite_codes")
      .select("code, is_active, updated_at")
      .eq("company_id", data.companyId)
      .maybeSingle();
    if (error) throw appError(error, "INVITE_LOAD_FAILED");
    return row ? { code: row.code, isActive: row.is_active, updatedAt: row.updated_at } : null;
  });

export const regenerateInviteCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) => z.object({ companyId: uuid }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "invite_code.manage");
    const { data: code, error } = await supabase.rpc("regenerate_invite_code", {
      _company_id: data.companyId,
    });
    if (error || !code) throw appError(error, "INVITE_UPDATE_FAILED");
    return { code };
  });

export const setInviteCodeActive = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; active: boolean }) =>
    z.object({ companyId: uuid, active: z.boolean() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "invite_code.manage");
    const { error } = await supabase.rpc("set_invite_code_active", {
      _company_id: data.companyId,
      _active: data.active,
    });
    if (error) throw appError(error, "INVITE_UPDATE_FAILED");
    return { ok: true as const };
  });
