import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Loader2 } from "lucide-react";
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
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { invalidatePeople, NO_TITLE } from "@/components/employees/shared";
import type { CompanyAccess } from "@/hooks/use-company-access";
import { errorMessage } from "@/lib/app-errors";
import { decideJoinRequest } from "@/lib/employees.functions";
import type { JobTitle } from "@/lib/job-titles.functions";
import { canAssignJobTitle } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";

export type RequestAction = { kind: "approve" | "reject"; memberId: string; name: string };

/** Approve (with a job title) or reject a pending registration request. */
export function RequestDecisionDialogs({
  action,
  onClose,
  access,
  jobTitles,
}: {
  action: RequestAction | null;
  onClose: () => void;
  access: CompanyAccess;
  jobTitles: JobTitle[];
}) {
  const { t, fmt } = usePreferences();
  const queryClient = useQueryClient();
  const decide = useServerFn(decideJoinRequest);
  const [jobTitleId, setJobTitleId] = useState<string>(NO_TITLE);

  const mutation = useMutation({
    mutationFn: (vars: { memberId: string; approve: boolean; jobTitleId: string | null }) =>
      decide({ data: { companyId: access.companyId, ...vars } }),
    onSuccess: async (_res, vars) => {
      toast.success(vars.approve ? t.employees.approved : t.employees.rejectedToast);
      await invalidatePeople(queryClient, access.companyId);
      setJobTitleId(NO_TITLE);
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err, t)),
  });

  const assignable = jobTitles.filter((jt) => canAssignJobTitle(access, jt.permissions));
  const close = (open: boolean) => {
    if (!open && !mutation.isPending) {
      setJobTitleId(NO_TITLE);
      onClose();
    }
  };

  return (
    <>
      <Dialog open={action?.kind === "approve"} onOpenChange={close}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{fmt(t.employees.approveTitle, { name: action?.name ?? "" })}</DialogTitle>
            <DialogDescription>{t.employees.approveBody}</DialogDescription>
          </DialogHeader>
          <div className="space-y-2">
            <Label>{t.employees.jobTitle}</Label>
            <Select value={jobTitleId} onValueChange={setJobTitleId}>
              <SelectTrigger className="h-11" aria-label={t.employees.jobTitle}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NO_TITLE}>{t.employees.noJobTitle}</SelectItem>
                {assignable.map((jt) => (
                  <SelectItem key={jt.id} value={jt.id}>
                    {jt.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            {!access.isOwner && (
              <p className="text-xs text-muted-foreground">{t.employees.assignRestricted}</p>
            )}
          </div>
          <DialogFooter className="gap-2">
            <Button variant="outline" onClick={() => close(false)} disabled={mutation.isPending}>
              {t.common.cancel}
            </Button>
            <Button
              variant="hero"
              disabled={mutation.isPending || !action}
              onClick={() =>
                action &&
                mutation.mutate({
                  memberId: action.memberId,
                  approve: true,
                  jobTitleId: jobTitleId === NO_TITLE ? null : jobTitleId,
                })
              }
            >
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {t.employees.approve}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <AlertDialog open={action?.kind === "reject"} onOpenChange={close}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>{t.employees.rejectTitle}</AlertDialogTitle>
            <AlertDialogDescription>
              {fmt(t.employees.rejectBody, { name: action?.name ?? "" })}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              disabled={mutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (action)
                  mutation.mutate({ memberId: action.memberId, approve: false, jobTitleId: null });
              }}
            >
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {t.employees.reject}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
