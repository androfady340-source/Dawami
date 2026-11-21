import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appError } from "@/lib/app-errors";
import { requireCompanyOwner, requireCompanyPermission } from "@/lib/authz";
import { PERMISSIONS, type Permission } from "@/lib/permissions";

const uuid = z.string().uuid();
const nameSchema = z.string().trim().min(2).max(80);
const descriptionSchema = z.string().trim().max(500).nullable();

export interface JobTitle {
  id: string;
  name: string;
  description: string | null;
  permissions: Permission[];
}

/** Job titles of a company, visible to its active members (RLS). */
export const listJobTitles = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) => z.object({ companyId: uuid }).parse(input))
  .handler(async ({ data, context }): Promise<JobTitle[]> => {
    const { data: rows, error } = await context.supabase
      .from("job_titles")
      .select("id, name, description, job_title_permissions(permission)")
      .eq("company_id", data.companyId)
      .order("name", { ascending: true });
    if (error) throw appError(error, "JOB_TITLES_LOAD_FAILED");
    return (rows ?? []).map((r) => ({
      id: r.id,
      name: r.name,
      description: r.description ?? null,
      permissions: (r.job_title_permissions ?? [])
        .map((p) => p.permission)
        .sort((a, b) => PERMISSIONS.indexOf(a) - PERMISSIONS.indexOf(b)),
    }));
  });

export const createJobTitle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; name: string; description: string | null }) =>
    z.object({ companyId: uuid, name: nameSchema, description: descriptionSchema }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "job_titles.create");
    const { data: id, error } = await supabase.rpc("create_job_title", {
      _company_id: data.companyId,
      _name: data.name,
      _description: data.description ?? "",
    });
    if (error || !id) throw appError(error, "JOB_TITLE_SAVE_FAILED");
    return { id };
  });

export const updateJobTitle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: { companyId: string; jobTitleId: string; name: string; description: string | null }) =>
      z
        .object({
          companyId: uuid,
          jobTitleId: uuid,
          name: nameSchema,
          description: descriptionSchema,
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "job_titles.edit");
    const { error } = await supabase.rpc("update_job_title", {
      _job_title_id: data.jobTitleId,
      _name: data.name,
      _description: data.description ?? "",
    });
    if (error) throw appError(error, "JOB_TITLE_SAVE_FAILED");
    return { ok: true as const };
  });

export const deleteJobTitle = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; jobTitleId: string }) =>
    z.object({ companyId: uuid, jobTitleId: uuid }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyPermission(supabase, userId, data.companyId, "job_titles.delete");
    const { error } = await supabase.rpc("delete_job_title", { _job_title_id: data.jobTitleId });
    if (error) throw appError(error, "JOB_TITLE_DELETE_FAILED");
    return { ok: true as const };
  });

/** Owner-only: replace the permissions of a job title. */
export const setJobTitlePermissions = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string; jobTitleId: string; permissions: Permission[] }) =>
    z
      .object({
        companyId: uuid,
        jobTitleId: uuid,
        permissions: z.array(z.enum(PERMISSIONS)).max(PERMISSIONS.length),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyOwner(supabase, userId, data.companyId);
    const { error } = await supabase.rpc("set_job_title_permissions", {
      _job_title_id: data.jobTitleId,
      _permissions: [...new Set(data.permissions)],
    });
    if (error) throw appError(error, "PERMISSIONS_SAVE_FAILED");
    return { ok: true as const };
  });
