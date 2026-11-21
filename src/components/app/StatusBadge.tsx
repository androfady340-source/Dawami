import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { MemberStatus } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";

const STYLES: Record<MemberStatus, string> = {
  active: "border-success/30 bg-success/12 text-success",
  pending: "border-gold/40 bg-gold/15 text-accent-foreground",
  rejected: "border-destructive/30 bg-destructive/10 text-destructive",
  inactive: "border-border bg-muted text-muted-foreground",
  archived: "border-dashed border-border bg-transparent text-muted-foreground",
};

export function StatusBadge({ status, className }: { status: MemberStatus; className?: string }) {
  const { t } = usePreferences();
  return (
    <Badge
      variant="outline"
      className={cn("whitespace-nowrap font-medium", STYLES[status], className)}
    >
      {t.status[status]}
    </Badge>
  );
}
