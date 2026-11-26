import { queryOptions } from "@tanstack/react-query";

import { getCompanyBilling } from "@/lib/billing.functions";

export const companyBillingQueryOptions = (companyId: string) =>
  queryOptions({
    queryKey: ["company-billing", companyId],
    queryFn: () => getCompanyBilling({ data: { companyId } }),
    staleTime: 20_000,
  });