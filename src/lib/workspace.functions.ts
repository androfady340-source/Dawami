import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { appError } from "@/lib/app-errors";
import { TIMEZONES } from "@/lib/timezones";

const languageSchema = z.enum(["ar", "en"]);
const themeSchema = z.enum(["light", "dark", "system"]);
const timezoneSchema = z.enum(TIMEZONES);
const companyNameSchema = z.string().trim().min(2).max(120);

export type CompanyRole = "owner" | "manager" | "employee";
export type MemberStatus = "pending" | "active" | "rejected" | "inactive" | "archived";

export interface WorkspaceMembership {
  memberId: string;
  companyId: string;
  companyName: string;
  role: CompanyRole;
  status: MemberStatus;
  jobTitleName: string | null;
  /** Effective permissions in this company (empty unless the membership is active). */
  permissions: string[];
  subscriptionStatus: "trial" | "active" | "expired" | "suspended" | "pending";
  subscriptionEndsAt: string | null;
}

export interface Workspace {
  user: { id: string; email: string | null };
  profile: {
    fullName: string | null;
    avatarUrl: string | null;
    preferredLanguage: "ar" | "en";
    preferredTheme: "light" | "dark" | "system";
    /** True until the user (or app) has ever updated the profile. */
    isPristine: boolean;
  };
  /** Every membership of the user, including pending and rejected requests. */
  memberships: WorkspaceMembership[];
  isPlatformOwner: boolean;
}

/** Current user, their profile, companies they belong to, and platform role. */
export const getWorkspace = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }): Promise<Workspace> => {
    const { supabase, userId, claims } = context;

    const [profileRes, membershipsRes, rolesRes] = await Promise.all([
      supabase
        .from("profiles")
        .select(
          "full_name, avatar_url, preferred_language, preferred_theme, created_at, updated_at",
        )
        .eq("id", userId)
        .maybeSingle(),
      supabase.rpc("my_memberships"),
      supabase.from("user_roles").select("role").eq("user_id", userId),
    ]);

    if (profileRes.error || membershipsRes.error || rolesRes.error) {
      console.error("getWorkspace failed", profileRes.error, membershipsRes.error, rolesRes.error);
      throw new Error("WORKSPACE_LOAD_FAILED");
    }

    const memberships: WorkspaceMembership[] = (membershipsRes.data ?? []).map((row) => ({
      memberId: row.member_id,
      companyId: row.company_id,
      companyName: row.company_name,
      role: row.role,
      status: row.status,
      jobTitleName: row.job_title_name ?? null,
      permissions: row.permissions ?? [],
      subscriptionStatus: "expired",
      subscriptionEndsAt: null,
    }));

    const companyIds = [...new Set(memberships.map((membership) => membership.companyId))];
    const subscriptionsRes = companyIds.length
      ? await supabase
          .from("company_subscriptions")
          .select("company_id, status, current_period_end")
          .in("company_id", companyIds)
      : { data: [], error: null };
    if (subscriptionsRes.error) {
      console.error("getWorkspace subscriptions failed", subscriptionsRes.error);
      throw new Error("WORKSPACE_LOAD_FAILED");
    }
    const subscriptions = new Map(
      (subscriptionsRes.data ?? []).map((subscription) => [subscription.company_id, subscription]),
    );
    const states = await Promise.all(
      companyIds.map(async (companyId) => {
        const { data, error } = await supabase.rpc("company_subscription_state", {
          _company_id: companyId,
        });
        if (error) {
          console.error("getWorkspace subscription state failed", companyId, error);
          throw new Error("WORKSPACE_LOAD_FAILED");
        }
        return [companyId, data] as const;
      }),
    );
    const subscriptionStates = new Map(states);
    for (const membership of memberships) {
      const subscription = subscriptions.get(membership.companyId);
      membership.subscriptionStatus = (
        subscriptionStates.get(membership.companyId) ?? "expired"
      ) as WorkspaceMembership["subscriptionStatus"];
      membership.subscriptionEndsAt = subscription?.current_period_end ?? null;
    }

    const email = typeof claims.email === "string" ? claims.email : null;

    return {
      user: { id: userId, email },
      profile: {
        fullName: profileRes.data?.full_name ?? null,
        avatarUrl: profileRes.data?.avatar_url ?? null,
        preferredLanguage: profileRes.data?.preferred_language ?? "ar",
        preferredTheme: profileRes.data?.preferred_theme ?? "system",
        isPristine: !profileRes.data || profileRes.data.created_at === profileRes.data.updated_at,
      },
      memberships,
      isPlatformOwner: (rolesRes.data ?? []).some((r) => r.role === "platform_owner"),
    };
  });

/** Request access to a company with its invitation code (stays pending until approved). */
export const joinCompanyWithCode = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { code: string }) =>
    z.object({ code: z.string().trim().min(4).max(32) }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: companyId, error } = await context.supabase.rpc("request_to_join_company", {
      _code: data.code,
    });
    if (error || !companyId) {
      if (error && !error.message.match(/^[A-Z_]+$/)) console.error("joinCompany failed", error);
      throw appError(error, "JOIN_FAILED");
    }
    return { companyId };
  });

/** Company details visible to any member of that company (RLS enforced). */
export const getCompanyDetails = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) =>
    z.object({ companyId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    const [companyRes, settingsRes, memberRes, countRes] = await Promise.all([
      supabase
        .from("companies")
        .select("id, name, created_at")
        .eq("id", data.companyId)
        .maybeSingle(),
      supabase
        .from("company_settings")
        .select("default_language, timezone, week_start_day")
        .eq("company_id", data.companyId)
        .maybeSingle(),
      supabase
        .from("company_members")
        .select("role")
        .eq("company_id", data.companyId)
        .eq("user_id", userId)
        .eq("status", "active")
        .maybeSingle(),
      supabase.rpc("company_active_member_count", { _company_id: data.companyId }),
    ]);

    if (companyRes.error || settingsRes.error || memberRes.error || countRes.error) {
      console.error(
        "getCompanyDetails failed",
        companyRes.error,
        settingsRes.error,
        memberRes.error,
      );
      throw new Error("COMPANY_LOAD_FAILED");
    }
    if (!companyRes.data) throw new Error("COMPANY_NOT_FOUND");

    return {
      company: {
        id: companyRes.data.id,
        name: companyRes.data.name,
        createdAt: companyRes.data.created_at,
      },
      settings: {
        defaultLanguage: settingsRes.data?.default_language ?? "ar",
        timezone: settingsRes.data?.timezone ?? "Asia/Riyadh",
        weekStartDay: settingsRes.data?.week_start_day ?? 0,
      },
      role: (memberRes.data?.role ?? null) as CompanyRole | null,
      memberCount: countRes.data ?? 0,
    };
  });

/** Creates a company; the caller becomes its owner (atomic, in the database). */
export const createCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { name: string; timezone: string; defaultLanguage: "ar" | "en" }) =>
    z
      .object({
        name: companyNameSchema,
        timezone: timezoneSchema,
        defaultLanguage: languageSchema,
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { data: companyId, error } = await context.supabase.rpc("create_company", {
      _name: data.name,
      _timezone: data.timezone,
      _default_language: data.defaultLanguage,
    });
    if (error || !companyId) {
      console.error("createCompany failed", error);
      throw new Error("COMPANY_CREATE_FAILED");
    }
    return { companyId };
  });

/** Owner-only update of company details and defaults. */
export const updateCompany = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      companyId: string;
      name: string;
      defaultLanguage: "ar" | "en";
      timezone: string;
      weekStartDay: number;
    }) =>
      z
        .object({
          companyId: z.string().uuid(),
          name: companyNameSchema,
          defaultLanguage: languageSchema,
          timezone: timezoneSchema,
          weekStartDay: z.number().int().min(0).max(6),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;

    // Server-side authorization; RLS enforces the same rule again in the database.
    const { data: isOwner, error: roleError } = await supabase.rpc("has_company_role", {
      _user_id: userId,
      _company_id: data.companyId,
      _role: "owner",
    });
    if (roleError) throw new Error("COMPANY_UPDATE_FAILED");
    if (!isOwner) throw new Error("FORBIDDEN");

    const companyRes = await supabase
      .from("companies")
      .update({ name: data.name })
      .eq("id", data.companyId)
      .select("id");
    if (companyRes.error || !companyRes.data?.length) throw new Error("COMPANY_UPDATE_FAILED");

    const settingsRes = await supabase
      .from("company_settings")
      .update({
        default_language: data.defaultLanguage,
        timezone: data.timezone,
        week_start_day: data.weekStartDay,
      })
      .eq("company_id", data.companyId)
      .select("company_id");
    if (settingsRes.error || !settingsRes.data?.length) throw new Error("COMPANY_UPDATE_FAILED");

    return { ok: true as const };
  });

/** Updates the signed-in user's own profile and saved preferences. */
export const updateProfile = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator(
    (input: {
      fullName?: string | null;
      preferredLanguage?: "ar" | "en";
      preferredTheme?: "light" | "dark" | "system";
    }) =>
      z
        .object({
          fullName: z.string().trim().max(120).nullable().optional(),
          preferredLanguage: languageSchema.optional(),
          preferredTheme: themeSchema.optional(),
        })
        .parse(input),
  )
  .handler(async ({ data, context }) => {
    const patch: {
      full_name?: string | null;
      preferred_language?: "ar" | "en";
      preferred_theme?: "light" | "dark" | "system";
    } = {};
    if (data.fullName !== undefined) patch.full_name = data.fullName ? data.fullName : null;
    if (data.preferredLanguage) patch.preferred_language = data.preferredLanguage;
    if (data.preferredTheme) patch.preferred_theme = data.preferredTheme;
    if (Object.keys(patch).length === 0) return { ok: true as const };

    const { error } = await context.supabase
      .from("profiles")
      .update(patch)
      .eq("id", context.userId);
    if (error) {
      console.error("updateProfile failed", error);
      throw new Error("PROFILE_UPDATE_FAILED");
    }
    return { ok: true as const };
  });
