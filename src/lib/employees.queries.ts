import { queryOptions } from "@tanstack/react-query";

import { getInviteCode, listCompanyPeople, listMemberEvents } from "@/lib/employees.functions";
import { listJobTitles } from "@/lib/job-titles.functions";

export const peopleQueryOptions = (companyId: string) =>
  queryOptions({
    queryKey: ["people", companyId],
    queryFn: () => listCompanyPeople({ data: { companyId } }),
    staleTime: 15_000,
  });

export const memberEventsQueryOptions = (companyId: string, memberId: string) =>
  queryOptions({
    queryKey: ["memberEvents", companyId, memberId],
    queryFn: () => listMemberEvents({ data: { companyId, memberId } }),
    staleTime: 15_000,
  });

export const inviteCodeQueryOptions = (companyId: string) =>
  queryOptions({
    queryKey: ["inviteCode", companyId],
    queryFn: () => getInviteCode({ data: { companyId } }),
    staleTime: 30_000,
  });

export const jobTitlesQueryOptions = (companyId: string) =>
  queryOptions({
    queryKey: ["jobTitles", companyId],
    queryFn: () => listJobTitles({ data: { companyId } }),
    staleTime: 30_000,
  });
