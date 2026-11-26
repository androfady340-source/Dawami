import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

type AuthenticatedClient = SupabaseClient<Database>;

async function requirePlatformOwner(supabase: AuthenticatedClient, userId: string) {
  const { data, error } = await supabase.rpc("is_platform_owner", { _user_id: userId });
  if (error) throw new Error("PLATFORM_OWNER_CHECK_FAILED");
  if (!data) throw new Error("FORBIDDEN");
}

const planSchema = z.object({
  planId: z.string().uuid().nullable(),
  nameEn: z.string().trim().min(2).max(60),
  nameAr: z.string().trim().min(2).max(60),
  descriptionEn: z.string().max(500),
  descriptionAr: z.string().max(500),
  price: z.number().finite().min(0).max(10_000_000),
  currency: z.string().regex(/^[A-Z]{3}$/),
  durationDays: z.number().int().min(1).max(3660),
  maxEmployees: z.number().int().min(1).max(100_000).nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(100_000),
});

/** Owner-only subscription data and site-wide payment settings. */
export const getPlatformOwnerDashboard = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { supabase, userId } = context;
    await requirePlatformOwner(supabase, userId);

    const [plansRes, settingsRes, companiesRes, paymentsRes] = await Promise.all([
      supabase.from("subscription_plans").select("*").order("sort_order").order("created_at"),
      supabase
        .from("platform_settings")
        .select(
          "trial_days, trial_max_employees, payment_instructions_ar, payment_instructions_en, instapay_address",
        )
        .eq("id", 1)
        .maybeSingle(),
      supabase.rpc("platform_list_companies"),
      supabase.rpc("platform_list_payments"),
    ]);

    if (plansRes.error || settingsRes.error || companiesRes.error || paymentsRes.error) {
      console.error("getPlatformOwnerDashboard failed", plansRes.error, settingsRes.error);
      throw new Error("PLATFORM_DASHBOARD_LOAD_FAILED");
    }

    return {
      plans: plansRes.data ?? [],
      companies: companiesRes.data ?? [],
      payments: paymentsRes.data ?? [],
      settings: {
        trialDays: settingsRes.data?.trial_days ?? 14,
        trialMaxEmployees: settingsRes.data?.trial_max_employees ?? 10,
        paymentInstructionsAr: settingsRes.data?.payment_instructions_ar ?? "",
        paymentInstructionsEn: settingsRes.data?.payment_instructions_en ?? "",
        instapayAddress: settingsRes.data?.instapay_address ?? "01208744830",
      },
    };
  });

export const saveSubscriptionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: z.input<typeof planSchema>) => planSchema.parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePlatformOwner(supabase, userId);
    const { data: planId, error } = await supabase.rpc("save_subscription_plan", {
      // The database RPC accepts NULL to create a new plan; generated types omit that nullability.
      _plan_id: data.planId as string,
      _name_en: data.nameEn,
      _name_ar: data.nameAr,
      _description_en: data.descriptionEn,
      _description_ar: data.descriptionAr,
      _price: data.price,
      _currency: data.currency,
      _duration_days: data.durationDays,
      // NULL means there is no employee cap; generated RPC types omit that nullability.
      _max_employees: data.maxEmployees as number,
      _is_active: data.isActive,
      _sort_order: data.sortOrder,
    });
    if (error || !planId) throw new Error("PLAN_SAVE_FAILED");
    return { planId };
  });

export const deleteSubscriptionPlan = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { planId: string }) => z.object({ planId: z.string().uuid() }).parse(input))
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePlatformOwner(supabase, userId);
    const { error } = await supabase.rpc("delete_subscription_plan", { _plan_id: data.planId });
    if (error) throw new Error(error.message.includes("PLAN_IN_USE") ? "PLAN_IN_USE" : "PLAN_DELETE_FAILED");
    return { ok: true as const };
  });

export const setInstapayAddress = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { address: string }) =>
    z
      .object({ address: z.string().trim().min(3).max(80).regex(/^[A-Za-z0-9@._+-]{3,80}$/) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePlatformOwner(supabase, userId);
    const { error } = await supabase.rpc("set_instapay_address", { _address: data.address });
    if (error) throw new Error("PAYMENT_ADDRESS_SAVE_FAILED");
    return { ok: true as const };
  });

export const updatePlatformSettings = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {
    trialDays: number;
    trialMaxEmployees: number;
    instructionsEn: string;
    instructionsAr: string;
  }) =>
    z
      .object({
        trialDays: z.number().int().min(0).max(365),
        trialMaxEmployees: z.number().int().min(1).max(100_000),
        instructionsEn: z.string().max(4000),
        instructionsAr: z.string().max(4000),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePlatformOwner(supabase, userId);
    const { error } = await supabase.rpc("update_platform_settings", {
      _trial_days: data.trialDays,
      _trial_max_employees: data.trialMaxEmployees,
      _instructions_en: data.instructionsEn,
      _instructions_ar: data.instructionsAr,
    });
    if (error) throw new Error("PLATFORM_SETTINGS_SAVE_FAILED");
    return { ok: true as const };
  });

export const reviewSubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { paymentId: string; approve: boolean; note: string }) =>
    z
      .object({ paymentId: z.string().uuid(), approve: z.boolean(), note: z.string().max(500) })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requirePlatformOwner(supabase, userId);
    const { error } = await supabase.rpc("review_subscription_payment", {
      _payment_id: data.paymentId,
      _approve: data.approve,
      _note: data.note,
    });
    if (error) throw new Error(error.message.includes("NOT_PENDING") ? "NOT_PENDING" : "PAYMENT_REVIEW_FAILED");
    return { ok: true as const };
  });