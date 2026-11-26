import { createServerFn } from "@tanstack/react-start";
import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import type { Database } from "@/integrations/supabase/types";

type AuthenticatedClient = SupabaseClient<Database>;

async function requireCompanyOwner(
  supabase: AuthenticatedClient,
  userId: string,
  companyId: string,
) {
  const { data, error } = await supabase.rpc("has_company_role", {
    _user_id: userId,
    _company_id: companyId,
    _role: "owner",
  });
  if (error) throw new Error("COMPANY_PERMISSION_CHECK_FAILED");
  if (!data) throw new Error("FORBIDDEN");
}

export const getCompanyBilling = createServerFn({ method: "GET" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: { companyId: string }) =>
    z.object({ companyId: z.string().uuid() }).parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyOwner(supabase, userId, data.companyId);

    const [plansRes, settingsRes, subscriptionRes, paymentsRes] = await Promise.all([
      supabase
        .from("subscription_plans")
        .select("id, name_ar, name_en, description_ar, description_en, price, currency, duration_days, max_employees")
        .eq("is_active", true)
        .order("sort_order"),
      supabase
        .from("platform_settings")
        .select("instapay_address, payment_instructions_ar, payment_instructions_en")
        .eq("id", 1)
        .maybeSingle(),
      supabase
        .from("company_subscriptions")
        .select("plan_id, status, current_period_start, current_period_end")
        .eq("company_id", data.companyId)
        .maybeSingle(),
      supabase
        .from("subscription_payments")
        .select(
          "id, amount, currency, method, reference, paid_on, periods, plan_name_ar, plan_name_en, status, note, review_note, created_at",
        )
        .eq("company_id", data.companyId)
        .order("created_at", { ascending: false })
        .limit(20),
    ]);

    if (plansRes.error || settingsRes.error || subscriptionRes.error || paymentsRes.error) {
      console.error("getCompanyBilling failed", plansRes.error, settingsRes.error);
      throw new Error("BILLING_LOAD_FAILED");
    }

    return {
      plans: plansRes.data ?? [],
      subscription: subscriptionRes.data,
      payments: paymentsRes.data ?? [],
      paymentAddress: settingsRes.data?.instapay_address ?? "01208744830",
      instructionsAr: settingsRes.data?.payment_instructions_ar ?? "",
      instructionsEn: settingsRes.data?.payment_instructions_en ?? "",
    };
  });

export const submitCompanySubscriptionPayment = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: {
    companyId: string;
    planId: string;
    periods: number;
    reference: string;
    paidOn: string;
    note: string;
  }) =>
    z
      .object({
        companyId: z.string().uuid(),
        planId: z.string().uuid(),
        periods: z.number().int().min(1).max(12),
        reference: z.string().trim().min(2).max(100),
        paidOn: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        note: z.string().max(500),
      })
      .parse(input),
  )
  .handler(async ({ data, context }) => {
    const { supabase, userId } = context;
    await requireCompanyOwner(supabase, userId, data.companyId);
    const { data: paymentId, error } = await supabase.rpc("submit_subscription_payment", {
      _company_id: data.companyId,
      _plan_id: data.planId,
      _periods: data.periods,
      _method: "InstaPay",
      _reference: data.reference,
      _paid_on: data.paidOn,
      _note: data.note,
    });
    if (error) {
      if (error.message.includes("PAYMENT_PENDING_EXISTS")) throw new Error("PAYMENT_PENDING_EXISTS");
      if (error.message.includes("INVALID_PLAN")) throw new Error("INVALID_PLAN");
      throw new Error("PAYMENT_SUBMIT_FAILED");
    }
    if (!paymentId) throw new Error("PAYMENT_SUBMIT_FAILED");
    return { paymentId };
  });