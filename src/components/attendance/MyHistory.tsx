import { CalendarClock } from "lucide-react";

import { EmptyState } from "@/components/app/RouteStates";
import { DayStatusBadge } from "@/components/attendance/shared";
import { RecordTimes } from "@/components/attendance/RecordTimes";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { dayStatus } from "@/lib/attendance";
import type { MyAttendance } from "@/lib/attendance.functions";
import { formatDate } from "@/lib/format";
import { usePreferences } from "@/lib/preferences";

export function MyHistory({ data }: { data: MyAttendance }) {
  const { t, lang } = usePreferences();
  const now = new Date();
  return (
    <Card className="shadow-card">
      <CardHeader className="pb-3">
        <CardTitle className="text-base">{t.attendance.history}</CardTitle>
      </CardHeader>
      <CardContent>
        {data.records.length === 0 ? (
          <EmptyState icon={<CalendarClock />} message={t.attendance.noHistory} />
        ) : (
          <ul className="divide-y rounded-lg border" data-testid="my-attendance">
            {data.records.map((r) => (
              <li key={r.id} className="space-y-3 p-4">
                <div className="flex items-center justify-between gap-3">
                  <span className="font-medium">{formatDate(r.workDate, lang)}</span>
                  <DayStatusBadge status={dayStatus(r, now)} />
                </div>
                <RecordTimes record={r} timeZone={data.timezone} now={now} />
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
