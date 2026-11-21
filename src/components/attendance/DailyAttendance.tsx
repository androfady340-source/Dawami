import { useQuery } from "@tanstack/react-query";
import { Loader2, Users } from "lucide-react";
import { useState } from "react";

import { EmptyState } from "@/components/app/RouteStates";
import { PersonAvatar } from "@/components/app/PersonAvatar";
import { DayStatusBadge } from "@/components/attendance/shared";
import { RecordTimes } from "@/components/attendance/RecordTimes";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { attendanceMemberLabel, dayStatus, type DayStatus } from "@/lib/attendance";
import { dailyAttendanceQueryOptions } from "@/lib/attendance.queries";
import { formatNumber } from "@/lib/format";
import { usePreferences } from "@/lib/preferences";

export function DailyAttendance({
  companyId,
  today,
  timeZone,
}: {
  companyId: string;
  today: string;
  timeZone: string;
}) {
  const { t, fmt, lang } = usePreferences();
  const [date, setDate] = useState(today);
  const { data: rows, isPending, isError } = useQuery(dailyAttendanceQueryOptions(companyId, date));
  const now = new Date();

  const withStatus = (rows ?? []).map((row) => ({ row, status: dayStatus(row.record, now) }));
  const count = (s: DayStatus[]) => withStatus.filter((r) => s.includes(r.status)).length;
  const summary = [
    { label: t.attendance.summaryPresent, value: count(["completed", "checked_in", "missing_checkout"]) },
    { label: t.attendance.summaryIn, value: count(["checked_in"]) },
    { label: t.attendance.summaryMissing, value: count(["missing_checkout"]) },
    { label: t.attendance.summaryAbsent, value: count(["absent"]) },
  ];

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <Label htmlFor="attendance-date">{t.attendance.date}</Label>
          <Input
            id="attendance-date"
            type="date"
            value={date}
            max={today}
            onChange={(e) => e.target.value && setDate(e.target.value)}
            className="h-10 w-full sm:w-48"
          />
        </div>
        <p className="text-xs text-muted-foreground">
          {fmt(t.attendance.times, { timezone: timeZone.replace(/_/g, " ") })}
        </p>
      </div>

      <dl className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        {summary.map((s) => (
          <div key={s.label} className="rounded-lg bg-muted/60 p-3">
            <dt className="text-xs text-muted-foreground">{s.label}</dt>
            <dd className="font-display text-2xl font-semibold text-primary">
              {rows ? formatNumber(s.value, lang) : "—"}
            </dd>
          </div>
        ))}
      </dl>

      {isPending ? (
        <div className="flex justify-center py-12 text-muted-foreground" role="status">
          <Loader2 className="size-6 animate-spin" />
        </div>
      ) : isError ? (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {t.common.genericError}
        </p>
      ) : withStatus.length === 0 ? (
        <EmptyState icon={<Users />} message={t.attendance.dailyEmpty} />
      ) : (
        <ul className="divide-y rounded-lg border" data-testid="daily-attendance">
          {withStatus.map(({ row, status }) => (
            <li
              key={row.memberId}
              className="flex flex-col gap-3 p-4 lg:flex-row lg:items-center lg:gap-6"
              data-member-id={row.memberId}
            >
              <div className="flex min-w-0 items-center gap-3 lg:w-64">
                <PersonAvatar name={row.fullName} email={null} avatarUrl={row.avatarUrl} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{row.fullName || "—"}</p>
                  <p className="truncate text-xs text-muted-foreground">
                    {attendanceMemberLabel(row, t.roles)}
                  </p>
                </div>
                <DayStatusBadge status={status} className="lg:hidden" />
              </div>
              <div className="flex-1">
                {row.record ? (
                  <RecordTimes record={row.record} timeZone={timeZone} now={now} />
                ) : (
                  <p className="text-sm text-muted-foreground">—</p>
                )}
              </div>
              <DayStatusBadge status={status} className="hidden lg:inline-flex" />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
