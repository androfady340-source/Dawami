import { queryOptions } from "@tanstack/react-query";

import { getPlatformOwnerDashboard } from "@/lib/platform-owner.functions";

export const platformOwnerDashboardQueryOptions = () =>
  queryOptions({
    queryKey: ["platform-owner-dashboard"],
    queryFn: () => getPlatformOwnerDashboard(),
    staleTime: 30_000,
  });