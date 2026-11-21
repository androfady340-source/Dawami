import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/integrations/supabase/types";
import type { Permission } from "@/lib/permissions";

/**
 * Server-function guard: the caller must hold the permission in the company.
 * The database functions re-check the same rule, so this is defence in depth.
 */
export async function requireCompanyPermission(
  supabase: SupabaseClient<Database>,
  userId: string,
  companyId: string,
  permission: Permission,
): Promise<void> {
  const { data, error } = await supabase.rpc("has_company_permission", {
    _user_id: userId,
    _company_id: companyId,
    _permission: permission,
  });
  if (error) {
    console.error("permission check failed", error);
    throw new Error("PERMISSION_CHECK_FAILED");
  }
  if (!data) throw new Error("FORBIDDEN");
}

export async function requireCompanyOwner(
  supabase: SupabaseClient<Database>,
  userId: string,
  companyId: string,
): Promise<void> {
  const { data, error } = await supabase.rpc("has_company_role", {
    _user_id: userId,
    _company_id: companyId,
    _role: "owner",
  });
  if (error) throw new Error("PERMISSION_CHECK_FAILED");
  if (!data) throw new Error("FORBIDDEN");
}
