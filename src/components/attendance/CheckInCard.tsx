import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Clock, Loader2, LogIn, LogOut, MapPin, MapPinOff, TriangleAlert } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useDuration } from "@/components/attendance/shared";
import { errorMessage } from "@/lib/app-errors";
import {
  MAX_GPS_ACCURACY_M,
  msUntilNextMinute,
  nearestWorkLocation,
  nextAttendanceAction,
  workedMinutes,
} from "@/lib/attendance";
import { recordAttendance, type MyAttendance } from "@/lib/attendance.functions";
import { formatDistance, formatTime } from "@/lib/format";
import { GeoError, geoMessage, readGps, type GpsReading } from "@/lib/geolocation";
import { usePreferences } from "@/lib/preferences";

interface Problem {
  message: string;
  detail?: string;
}

export function CheckInCard({
  companyId,
  data,
  canManageLocations,
  onOpenLocations,
}: {
  companyId: string;
  data: MyAttendance;
  canManageLocations: boolean;
  onOpenLocations: () => void;
}) {
  const { t, fmt, lang } = usePreferences();
  const queryClient = useQueryClient();
  const record = useServerFn(recordAttendance);
  const duration = useDuration();
  const [now, setNow] = useState(() => new Date());
  const [phase, setPhase] = useState<"idle" | "locating" | "recording">("idle");
  const [problem, setProblem] = useState<Problem | null>(null);

  // The clock shows minutes: tick on each whole minute so it never lags behind.
  useEffect(() => {
    let id: number;
    const tick = () => {
      const current = new Date();
      setNow(current);
      id = window.setTimeout(tick, msUntilNextMinute(current) + 50);
    };
    id = window.setTimeout(tick, msUntilNextMinute(new Date()) + 50);
    return () => window.clearTimeout(id);
  }, []);

  const tz = data.timezone;
  const next = nextAttendanceAction(data.records, data.today, now);
  const activeLocations = data.locations.filter((l) => l.isActive);
  const noLocations = activeLocations.length === 0;

  const mutation = useMutation({
    mutationFn: (vars: { action: "check_in" | "check_out"; gps: GpsReading }) =>
      record({ data: { companyId, action: vars.action, ...vars.gps } }),
    onSuccess: async (row, vars) => {
      setProblem(null);
      toast.success(
        fmt(vars.action === "check_in" ? t.attendance.checkedInToast : t.attendance.checkedOutToast, {
          time: formatTime(vars.action === "check_in" ? row.checkInAt : row.checkOutAt, lang, tz),
        }),
      );
      await queryClient.invalidateQueries({ queryKey: ["attendance", companyId] });
    },
    onError: (err, vars) => {
      const message = errorMessage(err, t);
      const code = err instanceof Error ? err.message : "";
      let detail: string | undefined;
      if (code === "OUTSIDE_WORK_AREA") {
        const nearest = nearestWorkLocation(vars.gps, data.locations);
        if (nearest)
          detail = fmt(t.attendance.outsideDetail, {
            distance: formatDistance(nearest.distanceM, lang),
            place: nearest.location.name,
            radius: formatDistance(nearest.location.radiusM, lang),
          });
      } else if (code === "LOCATION_INACCURATE") {
        detail = fmt(t.attendance.inaccurateDetail, {
          accuracy: formatDistance(vars.gps.accuracyM, lang),
          max: formatDistance(MAX_GPS_ACCURACY_M, lang),
        });
      }
      setProblem({ message, ...(detail ? { detail } : {}) });
      // The day's state may have changed elsewhere (another tab or device).
      void queryClient.invalidateQueries({ queryKey: ["attendance", companyId] });
    },
    onSettled: () => setPhase("idle"),
  });

  async function act(action: "check_in" | "check_out") {
    setProblem(null);
    setPhase("locating");
    let gps: GpsReading;
    try {
      gps = await readGps();
    } catch (err) {
      setPhase("idle");
      setProblem({
        message: geoMessage(err instanceof GeoError ? err.code : "unavailable", t.attendance),
      });
      return;
    }
    setPhase("recording");
    mutation.mutate({ action, gps });
  }

  const busy = phase !== "idle";

  return (
    <Card className="relative overflow-hidden border-0 bg-hero text-hero-foreground shadow-elegant">
      <div
        className="pattern-lattice absolute inset-0 text-hero-foreground opacity-30"
        aria-hidden="true"
      />
      <div
        className="absolute -end-20 -top-20 size-60 rounded-full bg-gold/25 blur-3xl"
        aria-hidden="true"
      />
      <CardContent className="relative space-y-6 p-5 md:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3 text-hero-foreground/75">
          <span className="flex items-center gap-2 text-sm">
            <Clock className="size-4" />
            {t.attendance.today}
          </span>
          <span className="font-display text-2xl font-semibold text-hero-foreground tabular-nums">
            {formatTime(now.toISOString(), lang, tz)}
          </span>
        </div>

        <div className="space-y-2" data-testid="attendance-state" data-state={next.kind}>
          {next.kind === "check_in" && (
            <p className="font-display text-2xl font-semibold md:text-3xl">
              {t.attendance.notCheckedIn}
            </p>
          )}
          {next.kind === "check_out" && (
            <>
              <p className="font-display text-2xl font-semibold md:text-3xl">
                {fmt(t.attendance.checkedInSince, {
                  time: formatTime(next.record.checkInAt, lang, tz),
                })}
              </p>
              <p className="text-sm text-hero-foreground/75">
                {fmt(t.attendance.worked, { duration: duration(workedMinutes(next.record, now)) })}
              </p>
            </>
          )}
          {next.kind === "done" && (
            <>
              <p className="font-display text-2xl font-semibold md:text-3xl">
                {t.attendance.dayComplete}
              </p>
              <p className="text-sm text-hero-foreground/75">
                {t.attendance.in} {formatTime(next.record.checkInAt, lang, tz)} ·{" "}
                {t.attendance.out} {formatTime(next.record.checkOutAt, lang, tz)} ·{" "}
                {fmt(t.attendance.worked, { duration: duration(workedMinutes(next.record, now)) })}
              </p>
            </>
          )}
        </div>

        {noLocations ? (
          <div className="flex flex-col gap-3 rounded-lg bg-hero-foreground/10 p-4 text-sm sm:flex-row sm:items-center sm:justify-between">
            <span className="flex items-start gap-2">
              <MapPinOff className="mt-0.5 size-4 shrink-0" />
              {t.attendance.noLocations}
            </span>
            {canManageLocations && (
              <Button variant="gold" size="sm" onClick={onOpenLocations}>
                {t.attendance.addLocationCta}
              </Button>
            )}
          </div>
        ) : (
          next.kind !== "done" && (
            <div className="space-y-3">
              <Button
                variant="gold"
                size="xl"
                className="w-full sm:w-auto sm:min-w-56"
                disabled={busy}
                onClick={() => act(next.kind === "check_in" ? "check_in" : "check_out")}
              >
                {busy ? (
                  <Loader2 className="animate-spin" />
                ) : next.kind === "check_in" ? (
                  <LogIn className="rtl:rotate-180" />
                ) : (
                  <LogOut className="rtl:rotate-180" />
                )}
                {phase === "locating"
                  ? t.attendance.locating
                  : phase === "recording"
                    ? t.attendance.recording
                    : next.kind === "check_in"
                      ? t.attendance.checkIn
                      : t.attendance.checkOut}
              </Button>
              <p className="flex items-start gap-2 text-xs text-hero-foreground/70">
                <MapPin className="mt-0.5 size-3.5 shrink-0" />
                {t.attendance.locationHint}
              </p>
            </div>
          )
        )}

        {problem && (
          <div
            role="alert"
            className="flex items-start gap-2 rounded-lg bg-destructive/90 p-3 text-sm text-destructive-foreground"
          >
            <TriangleAlert className="mt-0.5 size-4 shrink-0" />
            <div className="space-y-1">
              <p className="font-medium">{problem.message}</p>
              {problem.detail && <p className="opacity-90">{problem.detail}</p>}
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
