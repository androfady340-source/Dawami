import { ExternalLink, LogIn, LogOut } from "lucide-react";

import { useDuration } from "@/components/attendance/shared";
import { mapUrl, recordDurationMinutes } from "@/lib/attendance";
import type { AttendanceRecord } from "@/lib/attendance.functions";
import { formatDistance, formatTime } from "@/lib/format";
import { usePreferences } from "@/lib/preferences";

function Point({
  kind,
  at,
  place,
  distanceM,
  latitude,
  longitude,
  timeZone,
}: {
  kind: "in" | "out";
  at: string | null;
  place: string | null;
  distanceM: number | null;
  latitude: number | null;
  longitude: number | null;
  timeZone: string;
}) {
  const { t, fmt, lang } = usePreferences();
  const Icon = kind === "in" ? LogIn : LogOut;
  return (
    <div className="min-w-0 space-y-0.5">
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Icon className="size-3.5 rtl:rotate-180" />
        {kind === "in" ? t.attendance.in : t.attendance.out}
      </p>
      <p className="font-medium tabular-nums">{formatTime(at, lang, timeZone)}</p>
      {at && place && distanceM !== null && (
        <p className="break-words text-xs text-muted-foreground">
          {fmt(t.attendance.distanceFrom, { distance: formatDistance(distanceM, lang), place })}
        </p>
      )}
      {at && latitude !== null && longitude !== null && (
        <a
          href={mapUrl(latitude, longitude)}
          target="_blank"
          rel="noreferrer"
          className="inline-flex items-center gap-1 text-xs text-primary underline-offset-4 hover:underline"
        >
          {t.attendance.viewMap}
          <ExternalLink className="size-3" />
        </a>
      )}
    </div>
  );
}

/** Check-in, check-out and duration of one record. */
export function RecordTimes({
  record,
  timeZone,
  now,
}: {
  record: AttendanceRecord;
  timeZone: string;
  now: Date;
}) {
  const { t } = usePreferences();
  const duration = useDuration();
  const minutes = recordDurationMinutes(record, now);
  return (
    <div className="grid grid-cols-2 gap-3 text-sm sm:grid-cols-3">
      <Point
        kind="in"
        at={record.checkInAt}
        place={record.checkInLocationName}
        distanceM={record.checkInDistanceM}
        latitude={record.checkInLatitude}
        longitude={record.checkInLongitude}
        timeZone={timeZone}
      />
      <Point
        kind="out"
        at={record.checkOutAt}
        place={record.checkOutLocationName}
        distanceM={record.checkOutDistanceM}
        latitude={record.checkOutLatitude}
        longitude={record.checkOutLongitude}
        timeZone={timeZone}
      />
      <div className="space-y-0.5">
        <p className="text-xs text-muted-foreground">{t.attendance.duration}</p>
        <p className="font-medium">{minutes === null ? "—" : duration(minutes)}</p>
      </div>
    </div>
  );
}
