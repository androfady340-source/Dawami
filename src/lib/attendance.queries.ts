import { queryOptions } from "@tanstack/react-query";

import { getMyAttendance, listDailyAttendance } from "@/lib/attendance.functions";

export const myAttendanceQueryOptions = (companyId: string) =>
  queryOptions({
    queryKey: ["attendance", companyId, "me"],
    queryFn: () => getMyAttendance({ data: { companyId } }),
    staleTime: 15_000,
  });

export const dailyAttendanceQueryOptions = (companyId: string, date: string) =>
  queryOptions({
    queryKey: ["attendance", companyId, "daily", date],
    queryFn: () => listDailyAttendance({ data: { companyId, date } }),
    staleTime: 15_000,
  });
