import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { Suspense } from "react";

import { PageHeader } from "@/components/app/PageHeader";
import { RouteError } from "@/components/app/RouteStates";
import { CheckInCard } from "@/components/attendance/CheckInCard";
import { DailyAttendance } from "@/components/attendance/DailyAttendance";
import { MyHistory } from "@/components/attendance/MyHistory";
import { WorkLocations } from "@/components/attendance/WorkLocations";
import { Card, CardContent } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCompanyAccess, type CompanyAccess } from "@/hooks/use-company-access";
import { myAttendanceQueryOptions } from "@/lib/attendance.queries";
import { usePreferences } from "@/lib/preferences";

type Tab = "me" | "daily" | "locations";

interface AttendanceSearch {
  tab?: Tab;
}

export const Route = createFileRoute("/_authenticated/_app/attendance")({
  validateSearch: (search: Record<string, unknown>): AttendanceSearch => {
    const tab = search["tab"];
    return tab === "me" || tab === "daily" || tab === "locations" ? { tab } : {};
  },
  head: () => ({
    meta: [
      { title: "Attendance · DAWAMI" },
      {
        name: "description",
        content: "Check in and out with GPS and review daily attendance records.",
      },
      { property: "og:title", content: "Attendance · DAWAMI" },
      {
        property: "og:description",
        content: "Check in and out with GPS and review daily attendance records.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: AttendancePage,
  errorComponent: RouteError,
});

function Spinner() {
  return (
    <div className="flex justify-center py-16 text-muted-foreground" role="status">
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

function AttendancePage() {
  const { t } = usePreferences();
  const access = useCompanyAccess();
  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title={t.attendance.title} subtitle={t.attendance.subtitle} />
      <Suspense fallback={<Spinner />}>
        <AttendanceContent key={access.companyId} access={access} />
      </Suspense>
    </div>
  );
}

function AttendanceContent({ access }: { access: CompanyAccess }) {
  const { t } = usePreferences();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data } = useSuspenseQuery(myAttendanceQueryOptions(access.companyId));

  const canDaily = access.can("attendance.view");
  const canManage = access.can("attendance.manage");
  const allowed: Tab[] = ["me", ...(canDaily ? (["daily"] as const) : []), "locations"];
  const tab: Tab = search.tab && allowed.includes(search.tab) ? search.tab : "me";
  const setTab = (next: Tab) =>
    navigate({ search: next === "me" ? {} : { tab: next }, replace: true });

  return (
    <Tabs value={tab} onValueChange={(v) => setTab(v as Tab)} className="space-y-5">
      <TabsList className="h-auto w-full sm:h-9 sm:w-auto">
        <TabsTrigger value="me" className="flex-1 whitespace-normal leading-tight sm:flex-none sm:whitespace-nowrap">{t.attendance.tabMe}</TabsTrigger>
        {canDaily && <TabsTrigger value="daily" className="flex-1 whitespace-normal leading-tight sm:flex-none sm:whitespace-nowrap">{t.attendance.tabDaily}</TabsTrigger>}
        <TabsTrigger value="locations" className="flex-1 whitespace-normal leading-tight sm:flex-none sm:whitespace-nowrap">{t.attendance.tabLocations}</TabsTrigger>
      </TabsList>

      <TabsContent value="me" className="mt-0 space-y-5">
        <CheckInCard
          companyId={access.companyId}
          data={data}
          canManageLocations={canManage}
          onOpenLocations={() => setTab("locations")}
        />
        <MyHistory data={data} />
      </TabsContent>

      {canDaily && (
        <TabsContent value="daily" className="mt-0">
          <Card className="shadow-card">
            <CardContent className="p-3 sm:p-5">
              <DailyAttendance
                companyId={access.companyId}
                today={data.today}
                timeZone={data.timezone}
              />
            </CardContent>
          </Card>
        </TabsContent>
      )}

      <TabsContent value="locations" className="mt-0">
        <Card className="shadow-card">
          <CardContent className="p-3 sm:p-5">
            <WorkLocations
              companyId={access.companyId}
              locations={data.locations}
              canManage={canManage}
            />
          </CardContent>
        </Card>
      </TabsContent>
    </Tabs>
  );
}
