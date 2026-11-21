import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, KeyRound, Link2, Loader2, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { errorMessage } from "@/lib/app-errors";
import { regenerateInviteCode, setInviteCodeActive } from "@/lib/employees.functions";
import { inviteCodeQueryOptions } from "@/lib/employees.queries";
import { formatInviteCode } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function InviteCodeCard({
  companyId,
  canManage,
}: {
  companyId: string;
  canManage: boolean;
}) {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  const { data: invite } = useSuspenseQuery(inviteCodeQueryOptions(companyId));
  const regenerate = useServerFn(regenerateInviteCode);
  const setActive = useServerFn(setInviteCodeActive);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const refresh = () => queryClient.invalidateQueries({ queryKey: ["inviteCode", companyId] });

  const regenerateMutation = useMutation({
    mutationFn: () => regenerate({ data: { companyId } }),
    onSuccess: async () => {
      await refresh();
      setConfirmOpen(false);
    },
    onError: (err) => toast.error(errorMessage(err, t)),
  });
  const activeMutation = useMutation({
    mutationFn: (active: boolean) => setActive({ data: { companyId, active } }),
    onSuccess: refresh,
    onError: (err) => toast.error(errorMessage(err, t)),
  });

  async function copy(text: string, message: string) {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(message);
    } catch {
      toast.error(t.common.genericError);
    }
  }

  return (
    <Card className="overflow-hidden shadow-card">
      <CardContent className="flex flex-col gap-5 p-5 md:flex-row md:items-center md:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex size-10 shrink-0 items-center justify-center rounded-xl bg-accent text-accent-foreground">
            <KeyRound className="size-5" />
          </span>
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-semibold">{t.employees.inviteTitle}</h3>
              {invite && (
                <Badge
                  variant="outline"
                  className={cn(
                    invite.isActive
                      ? "border-success/30 bg-success/12 text-success"
                      : "bg-muted text-muted-foreground",
                  )}
                >
                  {invite.isActive ? t.employees.inviteAccepting : t.employees.inviteOff}
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">{t.employees.inviteBody}</p>
          </div>
        </div>

        {invite ? (
          <div className="flex flex-col gap-3 md:items-end">
            <div className="flex flex-wrap items-center gap-2">
              <code
                dir="ltr"
                data-testid="invite-code"
                className={cn(
                  "rounded-lg border bg-muted/60 px-3 py-2 font-mono text-base font-semibold tracking-[0.2em]",
                  !invite.isActive && "text-muted-foreground line-through",
                )}
              >
                {formatInviteCode(invite.code)}
              </code>
              <Button
                variant="outline"
                size="sm"
                onClick={() => copy(formatInviteCode(invite.code), t.employees.copied)}
              >
                <Copy />
                {t.employees.copy}
              </Button>
              <Button
                variant="outline"
                size="sm"
                onClick={() =>
                  copy(
                    `${window.location.origin}/auth?mode=signup&code=${invite.code}`,
                    t.employees.linkCopied,
                  )
                }
              >
                <Link2 />
                {t.employees.copyLink}
              </Button>
            </div>
            {canManage && (
              <div className="flex flex-wrap items-center gap-4">
                <label className="flex items-center gap-2 text-sm">
                  <Switch
                    checked={invite.isActive}
                    disabled={activeMutation.isPending}
                    onCheckedChange={(v) => activeMutation.mutate(v)}
                    aria-label={t.employees.inviteAccepting}
                  />
                  {t.employees.inviteAccepting}
                </label>
                <Button variant="ghost" size="sm" onClick={() => setConfirmOpen(true)}>
                  <RefreshCw />
                  {t.employees.inviteRegenerate}
                </Button>
              </div>
            )}
          </div>
        ) : (
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">{t.employees.inviteNone}</p>
            {canManage && (
              <Button
                variant="hero"
                onClick={() => regenerateMutation.mutate()}
                disabled={regenerateMutation.isPending}
              >
                {regenerateMutation.isPending && <Loader2 className="animate-spin" />}
                {t.employees.inviteCreate}
              </Button>
            )}
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={confirmOpen}
        onOpenChange={(o) => !regenerateMutation.isPending && setConfirmOpen(o)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.employees.inviteRegenerateTitle}</AlertDialogTitle>
            <AlertDialogDescription>{t.employees.inviteRegenerateBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={regenerateMutation.isPending}>
              {t.common.cancel}
            </AlertDialogCancel>
            <AlertDialogAction
              disabled={regenerateMutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                regenerateMutation.mutate();
              }}
            >
              {regenerateMutation.isPending && <Loader2 className="animate-spin" />}
              {t.employees.inviteRegenerate}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
