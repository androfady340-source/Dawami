import { queryOptions } from "@tanstack/react-query";

import { getCompanyDetails, getWorkspace } from "@/lib/workspace.functions";

export const workspaceQueryOptions = () =>
  queryOptions({
    queryKey: ["workspace"],
    queryFn: () => getWorkspace(),
    staleTime: 60_000,
  });

export const companyQueryOptions = (companyId: string) =>
  queryOptions({
    queryKey: ["company", companyId],
    queryFn: () => getCompanyDetails({ data: { companyId } }),
    staleTime: 30_000,
  });
