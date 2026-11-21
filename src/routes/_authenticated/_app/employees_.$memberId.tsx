import { useMutation, useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { ArrowLeft, Check, History, Info, Loader2, UserX, X } from "lucide-react";
import { Suspense, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PersonAvatar } from "@/components/app/PersonAvatar";
import { NoAccess, RouteError } from "@/components/app/RouteStates";
import { StatusBadge } from "@/components/app/StatusBadge";
import { RequestDecisionDialogs, type RequestAction } from "@/components/employees/RequestDialogs";
import {
  displayName,
  invalidatePeople,
  NO_TITLE,
  titlePermissionsOf,
} from "@/components/employees/shared";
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCompanyAccess, type CompanyAccess } from "@/hooks/use-company-access";
import { errorMessage } from "@/lib/app-errors";
import { setEmployeeStatus, updateEmployee, type CompanyPerson } from "@/lib/employees.functions";
import {
  jobTitlesQueryOptions,
  memberEventsQueryOptions,
  peopleQueryOptions,
} from "@/lib/employees.queries";
import { formatDate, formatDateTime } from "@/lib/format";
import type { JobTitle } from "@/lib/job-titles.functions";
import {
  allowedStatusChanges,
  canActOnMember,
  canAssignJobTitle,
  type MemberStatus,
} from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/_authenticated/_app/employees_/$memberId")({
  head: () => ({
    meta: [
      { title: "Employee details · DAWAMI" },
      { name: "description", content: "Employee record, status and history on DAWAMI." },
      { property: "og:title", content: "Employee details · DAWAMI" },
      { property: "og:description", content: "Employee record, status and history on DAWAMI." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EmployeeDetailsPage,
  errorComponent: RouteError,
});

function backTab(status: MemberStatus) {
  if (status === "pending" || status === "rejected") return "requests" as const;
  if (status === "archived") return "archived" as const;
  return undefined;
}

function EmployeeDetailsPage() {
  const { t } = usePreferences();
  const access = useCompanyAccess();
  const { memberId } = Route.useParams();
  if (!access.can("employees.view") && !access.can("requests.view")) {
    return <NoAccess message={t.employees.noAccess} />;
  }
  return <Details key={`${access.companyId}:${memberId}`} access={access} memberId={memberId} />;
}

function Details({ access, memberId }: { access: CompanyAccess; memberId: string }) {
  const { t, lang } = usePreferences();
  const { data: people } = useSuspenseQuery(peopleQueryOptions(access.companyId));
  const { data: jobTitles } = useSuspenseQuery(jobTitlesQueryOptions(access.companyId));
  const person = people.find((p) => p.memberId === memberId);

  if (!person) {
    return (
      <div className="mx-auto max-w-4xl space-y-6">
        <BackLink />
        <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed py-16 text-center">
          <UserX className="size-7 text-muted-foreground" />
          <p className="text-sm text-muted-foreground">{t.employees.notFound}</p>
        </div>
      </div>
    );
  }

  const name = displayName(person, t.employees.unnamed);
  const isRequest = person.status === "pending" || person.status === "rejected";

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <BackLink {...(backTab(person.status) ? { tab: backTab(person.status)! } : {})} />

      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <PersonAvatar
          name={person.fullName}
          email={person.email}
          avatarUrl={person.avatarUrl}
          className="size-14 text-base"
        />
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-2xl font-semibold">{name}</h2>
            <StatusBadge status={person.status} />
            {person.memberId === access.memberId && (
              <Badge variant="secondary">{t.employees.you}</Badge>
            )}
          </div>
          <p className="text-sm text-muted-foreground">
            <span dir="ltr">{person.email}</span>
            {" · "}
            {person.role === "owner"
              ? t.roles.owner
              : (person.jobTitleName ?? t.employees.noJobTitle)}
          </p>
        </div>
      </div>

      {isRequest ? (
        <RequestCard person={person} access={access} jobTitles={jobTitles} name={name} />
      ) : (
        <>
          <DetailsForm person={person} access={access} jobTitles={jobTitles} />
          <StatusCard person={person} access={access} jobTitles={jobTitles} />
        </>
      )}

      <Card className="shadow-card">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-base">
            <History className="size-4" />
            {t.employees.historyTitle}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <Suspense
            fallback={
              <div className="flex justify-center py-6 text-muted-foreground">
                <Loader2 className="size-5 animate-spin" />
              </div>
            }
          >
            <HistoryList companyId={access.companyId} memberId={person.memberId} />
          </Suspense>
        </CardContent>
      </Card>

      <p className="text-xs text-muted-foreground">
        {t.employees.colRequested}: {formatDate(person.requestedAt ?? person.createdAt, lang)}
      </p>
    </div>
  );
}

function BackLink({ tab }: { tab?: "requests" | "archived" }) {
  const { t } = usePreferences();
  return (
    <Button variant="ghost" size="sm" asChild className="-ms-2">
      <Link to="/employees" search={tab ? { tab } : {}}>
        <ArrowLeft className="rtl:rotate-180" />
        {t.employees.back}
      </Link>
    </Button>
  );
}

function ProtectionNote({ message }: { message: string }) {
  return (
    <p className="flex items-start gap-2 rounded-lg border border-dashed bg-muted/50 px-3 py-2.5 text-sm text-muted-foreground">
      <Info className="mt-0.5 size-4 shrink-0" />
      {message}
    </p>
  );
}

/** Why the actor can't change this record, or null when they can (for the given permission). */
function protectionReason(
  person: CompanyPerson,
  access: CompanyAccess,
  jobTitles: JobTitle[],
  t: ReturnType<typeof usePreferences>["t"],
): string | null {
  if (person.role === "owner") return t.employees.ownerProtected;
  if (person.memberId === access.memberId) return t.employees.selfProtected;
  if (!canAssignJobTitle(access, titlePermissionsOf(jobTitles, person.jobTitleId))) {
    return t.employees.targetRestricted;
  }
  return null;
}

function RequestCard({
  person,
  access,
  jobTitles,
  name,
}: {
  person: CompanyPerson;
  access: CompanyAccess;
  jobTitles: JobTitle[];
  name: string;
}) {
  const { t, fmt, lang } = usePreferences();
  const [action, setAction] = useState<RequestAction | null>(null);
  const canDecide =
    person.status === "pending" &&
    canActOnMember(
      access,
      { memberId: person.memberId, role: person.role, jobTitlePermissions: [] },
      "requests.approve",
    );
  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base">{t.employees.requestTitle}</CardTitle>
        <CardDescription>
          {fmt(t.employees.requestBody, {
            name,
            date: formatDate(person.requestedAt ?? person.createdAt, lang),
          })}
        </CardDescription>
      </CardHeader>
      {canDecide && (
        <CardContent className="flex flex-wrap gap-2">
          <Button
            variant="hero"
            onClick={() => setAction({ kind: "approve", memberId: person.memberId, name })}
          >
            <Check />
            {t.employees.approve}
          </Button>
          <Button
            variant="outline"
            className="text-destructive hover:text-destructive"
            onClick={() => setAction({ kind: "reject", memberId: person.memberId, name })}
          >
            <X />
            {t.employees.reject}
          </Button>
        </CardContent>
      )}
      <RequestDecisionDialogs
        action={action}
        onClose={() => setAction(null)}
        access={access}
        jobTitles={jobTitles}
      />
    </Card>
  );
}

function DetailsForm({
  person,
  access,
  jobTitles,
}: {
  person: CompanyPerson;
  access: CompanyAccess;
  jobTitles: JobTitle[];
}) {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  const save = useServerFn(updateEmployee);

  const [employeeNumber, setEmployeeNumber] = useState(person.employeeNumber ?? "");
  const [phone, setPhone] = useState(person.phone ?? "");
  const [hireDate, setHireDate] = useState(person.hireDate ?? "");
  const [jobTitleId, setJobTitleId] = useState(person.jobTitleId ?? NO_TITLE);

  const reason = protectionReason(person, access, jobTitles, t);
  const editableStatus = person.status === "active" || person.status === "inactive";
  const canEdit = access.can("employees.edit") && editableStatus && reason === null;

  const options = jobTitles.filter(
    (jt) => jt.id === person.jobTitleId || canAssignJobTitle(access, jt.permissions),
  );

  const mutation = useMutation({
    mutationFn: () =>
      save({
        data: {
          companyId: access.companyId,
          memberId: person.memberId,
          employeeNumber: employeeNumber.trim() || null,
          phone: phone.trim() || null,
          hireDate: hireDate || null,
          jobTitleId: jobTitleId === NO_TITLE ? null : jobTitleId,
        },
      }),
    onSuccess: async () => {
      toast.success(t.employees.detailsSaved);
      await invalidatePeople(queryClient, access.companyId);
    },
    onError: (err) => toast.error(errorMessage(err, t)),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (canEdit) mutation.mutate();
  }

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base">{t.employees.details}</CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {access.can("employees.edit") && editableStatus && reason && (
          <ProtectionNote message={reason} />
        )}
        <form onSubmit={onSubmit} className="space-y-5">
          <fieldset disabled={!canEdit || mutation.isPending} className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="emp-number">{t.employees.employeeNumber}</Label>
              <Input
                id="emp-number"
                dir="ltr"
                value={employeeNumber}
                onChange={(e) => setEmployeeNumber(e.target.value)}
                maxLength={40}
                className="h-11 text-start"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emp-phone">{t.employees.phone}</Label>
              <Input
                id="emp-phone"
                type="tel"
                dir="ltr"
                value={phone}
                onChange={(e) => setPhone(e.target.value.replace(/[^0-9+()\-\s]/g, ""))}
                maxLength={40}
                className="h-11 text-start"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="emp-hire">{t.employees.hireDate}</Label>
              <Input
                id="emp-hire"
                type="date"
                value={hireDate}
                onChange={(e) => setHireDate(e.target.value)}
                className="h-11"
              />
            </div>
            <div className="space-y-2">
              <Label>{t.employees.jobTitle}</Label>
              <Select value={jobTitleId} onValueChange={setJobTitleId} disabled={!canEdit}>
                <SelectTrigger className="h-11" aria-label={t.employees.jobTitle}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value={NO_TITLE}>{t.employees.noJobTitle}</SelectItem>
                  {options.map((jt) => (
                    <SelectItem key={jt.id} value={jt.id}>
                      {jt.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {canEdit && !access.isOwner && (
                <p className="text-xs text-muted-foreground">{t.employees.assignRestricted}</p>
              )}
            </div>
          </fieldset>
          {canEdit && (
            <div className="flex justify-end">
              <Button type="submit" variant="hero" disabled={mutation.isPending}>
                {mutation.isPending && <Loader2 className="animate-spin" />}
                {mutation.isPending ? t.common.saving : t.common.save}
              </Button>
            </div>
          )}
        </form>
      </CardContent>
    </Card>
  );
}

function StatusCard({
  person,
  access,
  jobTitles,
}: {
  person: CompanyPerson;
  access: CompanyAccess;
  jobTitles: JobTitle[];
}) {
  const { t, fmt } = usePreferences();
  const queryClient = useQueryClient();
  const setStatus = useServerFn(setEmployeeStatus);
  const [target, setTarget] = useState<"active" | "inactive" | "archived" | null>(null);

  const canChange = canActOnMember(
    access,
    {
      memberId: person.memberId,
      role: person.role,
      jobTitlePermissions: titlePermissionsOf(jobTitles, person.jobTitleId),
    },
    "employees.archive",
  );

  const mutation = useMutation({
    mutationFn: (status: "active" | "inactive" | "archived") =>
      setStatus({ data: { companyId: access.companyId, memberId: person.memberId, status } }),
    onSuccess: async () => {
      toast.success(t.employees.statusChanged);
      setTarget(null);
      await invalidatePeople(queryClient, access.companyId);
    },
    onError: (err) => toast.error(errorMessage(err, t)),
  });

  if (!access.can("employees.archive")) return null;

  const label = (to: MemberStatus) => {
    if (to === "archived") return t.employees.archive;
    if (to === "active") return t.employees.reactivate;
    return person.status === "archived" ? t.employees.restore : t.employees.deactivate;
  };
  const changes = allowedStatusChanges(person.status).filter(
    (s): s is "active" | "inactive" | "archived" => s !== "pending" && s !== "rejected",
  );
  const reason = protectionReason(person, access, jobTitles, t);

  return (
    <Card className="shadow-card">
      <CardHeader>
        <CardTitle className="text-base">{t.employees.statusTitle}</CardTitle>
        <CardDescription>{t.employees.statusBody}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        {!canChange && reason && <ProtectionNote message={reason} />}
        {canChange && (
          <div className="flex flex-wrap gap-2">
            {changes.map((s) => (
              <Button
                key={s}
                variant={s === "archived" ? "outline" : s === "active" ? "hero" : "secondary"}
                className={s === "archived" ? "text-destructive hover:text-destructive" : undefined}
                onClick={() => setTarget(s)}
              >
                {label(s)}
              </Button>
            ))}
          </div>
        )}
      </CardContent>

      <AlertDialog
        open={target !== null}
        onOpenChange={(o) => !o && !mutation.isPending && setTarget(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>
              {target && fmt(t.employees.confirmStatusTitle, { status: t.status[target] })}
            </AlertDialogTitle>
            <AlertDialogDescription>{t.employees.statusBody}</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={mutation.isPending}>{t.common.cancel}</AlertDialogCancel>
            <AlertDialogAction
              disabled={mutation.isPending}
              onClick={(e) => {
                e.preventDefault();
                if (target) mutation.mutate(target);
              }}
            >
              {mutation.isPending && <Loader2 className="animate-spin" />}
              {target && label(target)}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}

function HistoryList({ companyId, memberId }: { companyId: string; memberId: string }) {
  const { t, fmt, lang } = usePreferences();
  const { data: events } = useSuspenseQuery(memberEventsQueryOptions(companyId, memberId));
  if (events.length === 0) {
    return <p className="text-sm text-muted-foreground">{t.employees.historyEmpty}</p>;
  }
  return (
    <ol className="relative space-y-4 border-s ps-5">
      {events.map((e) => (
        <li key={e.id} className="relative">
          <span className="absolute -start-[25px] top-1.5 size-2.5 rounded-full border-2 border-background bg-primary" />
          <p className="text-sm font-medium">{t.employees.events[e.event]}</p>
          <p className="text-xs text-muted-foreground">
            {formatDateTime(e.createdAt, lang)}
            {e.actorName && <> · {fmt(t.employees.byActor, { name: e.actorName })}</>}
          </p>
        </li>
      ))}
    </ol>
  );
}
