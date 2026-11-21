import { Badge } from "@/components/ui/badge";
import type { DayStatus } from "@/lib/attendance";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

const STYLES: Record<DayStatus, string> = {
  completed: "border-success/30 bg-success/12 text-success",
  checked_in: "border-primary/30 bg-primary/10 text-primary",
  missing_checkout: "border-gold/40 bg-gold/15 text-accent-foreground",
  absent: "border-border bg-muted text-muted-foreground",
};

export function DayStatusBadge({ status, className }: { status: DayStatus; className?: string }) {
  const { t } = usePreferences();
  return (
    <Badge
      variant="outline"
      className={cn("whitespace-nowrap font-medium", STYLES[status], className)}
    >
      {t.attendance.dayStatus[status]}
    </Badge>
  );
}

export function useDuration() {
  const { t, fmt, lang } = usePreferences();
  return (minutes: number) => {
    const n = (v: number) => v.toLocaleString(lang === "ar" ? "ar-EG" : "en-US");
    return fmt(t.attendance.durationFormat, { h: n(Math.floor(minutes / 60)), m: n(minutes % 60) });
  };
}
