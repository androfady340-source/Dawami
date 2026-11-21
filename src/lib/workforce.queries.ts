import { queryOptions } from "@tanstack/react-query";

import { getLeave, getShifts } from "@/lib/workforce.functions";

export const shiftsQueryOptions = (companyId: string) =>
  queryOptions({ queryKey: ["shifts", companyId], queryFn: () => getShifts({ data: { companyId } }), staleTime: 15_000 });

export const leaveQueryOptions = (companyId: string, year: number) =>
  queryOptions({ queryKey: ["leave", companyId, year], queryFn: () => getLeave({ data: { companyId, year } }), staleTime: 15_000 });
