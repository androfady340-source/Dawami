import type { QueryClient } from "@tanstack/react-query";

import type { CompanyPerson } from "@/lib/employees.functions";
import type { JobTitle } from "@/lib/job-titles.functions";

/** Refresh everything that shows people after an approval, edit or status change. */
export function invalidatePeople(queryClient: QueryClient, companyId: string) {
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: ["people", companyId] }),
    queryClient.invalidateQueries({ queryKey: ["memberEvents", companyId] }),
    queryClient.invalidateQueries({ queryKey: ["company", companyId] }),
  ]);
}

export function titlePermissionsOf(
  jobTitles: readonly JobTitle[],
  jobTitleId: string | null,
): string[] {
  if (!jobTitleId) return [];
  return jobTitles.find((j) => j.id === jobTitleId)?.permissions ?? [];
}

export function displayName(person: Pick<CompanyPerson, "fullName" | "email">, fallback: string) {
  return person.fullName?.trim() || person.email || fallback;
}

export const NO_TITLE = "__none__";
