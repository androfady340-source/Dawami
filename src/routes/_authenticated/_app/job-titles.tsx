import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { BriefcaseBusiness, Loader2, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
import { EmptyState, NoAccess, RouteError } from "@/components/app/RouteStates";
import { JobTitleDialog } from "@/components/job-titles/JobTitleDialog";
import { PermissionChips } from "@/components/job-titles/PermissionMatrix";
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
import { Card, CardContent } from "@/components/ui/card";
import { useCompanyAccess, type CompanyAccess } from "@/hooks/use-company-access";
import { errorMessage } from "@/lib/app-errors";
import { jobTitlesQueryOptions, peopleQueryOptions } from "@/lib/employees.queries";
import { deleteJobTitle, type JobTitle } from "@/lib/job-titles.functions";
import { JOB_TITLES_PAGE_PERMISSIONS } from "@/lib/navigation";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/_authenticated/_app/job-titles")({
  head: () => ({
    meta: [
      { title: "Job titles & permissions · DAWAMI" },
      {
        name: "description",
        content: "Define your company's job titles and what each one can do.",
      },
      { property: "og:title", content: "Job titles & permissions · DAWAMI" },
      {
        property: "og:description",
        content: "Define your company's job titles and what each one can do.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: JobTitlesPage,
  errorComponent: RouteError,
});

function JobTitlesPage() {
  const { t } = usePreferences();
  const access = useCompanyAccess();
  if (!access.canAny(JOB_TITLES_PAGE_PERMISSIONS)) {
    return <NoAccess message={t.jobTitles.noAccess} />;
  }
  return <JobTitlesList key={access.companyId} access={access} />;
}

type DialogState = { mode: "create" } | { mode: "edit"; title: JobTitle } | null;

function JobTitlesList({ access }: { access: CompanyAccess }) {
  const { t, fmt } = usePreferences();
  const { data: jobTitles } = useSuspenseQuery(jobTitlesQueryOptions(access.companyId));
  const { data: people } = useQuery({
    ...peopleQueryOptions(access.companyId),
    enabled: access.can("employees.view"),
  });
  const [dialog, setDialog] = useState<DialogState>(null);
  const [toDelete, setToDelete] = useState<JobTitle | null>(null);

  const assignedCount = useMemo(() => {
    const counts = new Map<string, number>();
    for (const p of people ?? []) {
      if (p.jobTitleId && (p.status === "active" || p.status === "inactive")) {
        counts.set(p.jobTitleId, (counts.get(p.jobTitleId) ?? 0) + 1);
      }
    }
    return counts;
  }, [people]);

  const canEditAny = access.can("job_titles.edit") || access.isOwner;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader
        title={t.jobTitles.title}
        subtitle={t.jobTitles.subtitle}
        actions={
          access.can("job_titles.create") && (
            <Button variant="hero" onClick={() => setDialog({ mode: "create" })}>
              <Plus />
              {t.jobTitles.create}
            </Button>
          )
        }
      />

      {jobTitles.length === 0 ? (
        <EmptyState icon={<BriefcaseBusiness />} message={t.jobTitles.empty} />
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {jobTitles.map((jt) => {
            const count = people ? (assignedCount.get(jt.id) ?? 0) : undefined;
            return (
              <li key={jt.id}>
                <Card className="h-full shadow-card">
                  <CardContent className="flex h-full flex-col gap-4 p-5">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0 space-y-1">
                        <h3 className="truncate font-semibold">{jt.name}</h3>
                        {jt.description && (
                          <p className="text-sm text-muted-foreground">{jt.description}</p>
                        )}
                      </div>
                      <div className="flex shrink-0 gap-1">
                        {canEditAny && (
                          <Button
                            variant="ghost"
                            size="icon"
                            aria-label={`${t.jobTitles.edit}: ${jt.name}`}
                            onClick={() => setDialog({ mode: "edit", title: jt })}
                          >
                            <Pencil />
                          </Button>
                        )}
                        {access.can("job_titles.delete") && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-destructive hover:text-destructive"
                            aria-label={`${t.jobTitles.delete}: ${jt.name}`}
                            onClick={() => setToDelete(jt)}
                          >
                            <Trash2 />
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="mt-auto space-y-3">
                      <PermissionChips permissions={jt.permissions} />
                      <p className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span>
                          {fmt(t.jobTitles.permissionCount, { count: jt.permissions.length })}
                        </span>
                        {count !== undefined && (
                          <span className="inline-flex items-center gap-1">
                            <Users className="size-3.5" />
                            {fmt(t.jobTitles.assigned, { count })}
                          </span>
                        )}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              </li>
            );
          })}
        </ul>
      )}

      {dialog && (
        <JobTitleDialog
          key={dialog.mode === "edit" ? dialog.title.id : "new"}
          open
          onOpenChange={(o) => !o && setDialog(null)}
          access={access}
          {...(dialog.mode === "edit" ? { title: dialog.title } : {})}
        />
      )}
      <DeleteDialog
        title={toDelete}
        onClose={() => setToDelete(null)}
        companyId={access.companyId}
      />
    </div>
  );
}

function DeleteDialog({
  title,
  onClose,
  companyId,
}: {
  title: JobTitle | null;
  onClose: () => void;
  companyId: string;
}) {
  const { t, fmt } = usePreferences();
  const queryClient = useQueryClient();
  const remove = useServerFn(deleteJobTitle);
  const mutation = useMutation({
    mutationFn: (jobTitleId: string) => remove({ data: { companyId, jobTitleId } }),
    onSuccess: async () => {
      toast.success(t.jobTitles.deleted);
      await queryClient.invalidateQueries({ queryKey: ["jobTitles", companyId] });
      onClose();
    },
    onError: (err) => toast.error(errorMessage(err, t)),
  });
  return (
    <AlertDialog open={title !== null} onOpenChange={(o) => !o && !mutation.isPending && onClose()}>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>
            {fmt(t.jobTitles.deleteTitle, { name: title?.name ?? "" })}
          </AlertDialogTitle>
          <AlertDialogDescription>{t.jobTitles.deleteBody}</AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={mutation.isPending}>{t.common.cancel}</AlertDialogCancel>
          <AlertDialogAction
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            disabled={mutation.isPending}
            onClick={(e) => {
              e.preventDefault();
              if (title) mutation.mutate(title.id);
            }}
          >
            {mutation.isPending && <Loader2 className="animate-spin" />}
            {t.jobTitles.delete}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
