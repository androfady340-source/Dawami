import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Archive, Check, ChevronLeft, Inbox, Loader2, Search, Users, X } from "lucide-react";
import { Suspense, useMemo, useState, type ReactNode } from "react";

import { InviteCodeCard } from "@/components/employees/InviteCodeCard";
import { RequestDecisionDialogs, type RequestAction } from "@/components/employees/RequestDialogs";
import { displayName } from "@/components/employees/shared";
import { PageHeader } from "@/components/app/PageHeader";
import { PersonAvatar } from "@/components/app/PersonAvatar";
import { EmptyState, NoAccess, RouteError } from "@/components/app/RouteStates";
import { StatusBadge } from "@/components/app/StatusBadge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useCompanyAccess, type CompanyAccess } from "@/hooks/use-company-access";
import type { CompanyPerson } from "@/lib/employees.functions";
import { jobTitlesQueryOptions, peopleQueryOptions } from "@/lib/employees.queries";
import { formatDate } from "@/lib/format";
import { EMPLOYEES_PAGE_PERMISSIONS } from "@/lib/navigation";
import { usePreferences } from "@/lib/preferences";

type Tab = "employees" | "requests" | "archived";
type StatusFilter = "active" | "inactive";

interface EmployeesSearch {
  tab?: Tab;
  q?: string;
  status?: StatusFilter;
}

export const Route = createFileRoute("/_authenticated/_app/employees")({
  validateSearch: (search: Record<string, unknown>): EmployeesSearch => {
    const out: EmployeesSearch = {};
    const tab = search["tab"];
    if (tab === "employees" || tab === "requests" || tab === "archived") out.tab = tab;
    const q = search["q"];
    if (typeof q === "string" && q.trim()) out.q = q.slice(0, 100);
    const status = search["status"];
    if (status === "active" || status === "inactive") out.status = status;
    return out;
  },
  head: () => ({
    meta: [
      { title: "Employees · DAWAMI" },
      {
        name: "description",
        content: "Manage your company's employees and registration requests.",
      },
      { property: "og:title", content: "Employees · DAWAMI" },
      {
        property: "og:description",
        content: "Manage your company's employees and registration requests.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: EmployeesPage,
  errorComponent: RouteError,
});

function Spinner() {
  return (
    <div className="flex justify-center py-16 text-muted-foreground" role="status">
      <Loader2 className="size-6 animate-spin" />
    </div>
  );
}

function EmployeesPage() {
  const { t } = usePreferences();
  const access = useCompanyAccess();

  if (!access.canAny(EMPLOYEES_PAGE_PERMISSIONS)) {
    return <NoAccess message={t.employees.noAccess} />;
  }
  const canPeople = access.can("employees.view") || access.can("requests.view");
  const canInvite = access.canAny(["invite_code.view", "invite_code.manage"]);

  return (
    <div className="mx-auto max-w-6xl space-y-6">
      <PageHeader title={t.employees.title} subtitle={t.employees.subtitle} />
      {canInvite && (
        <Suspense fallback={<Spinner />}>
          <InviteCodeCard
            key={access.companyId}
            companyId={access.companyId}
            canManage={access.can("invite_code.manage")}
          />
        </Suspense>
      )}
      {canPeople && (
        <Suspense fallback={<Spinner />}>
          <PeopleSection key={access.companyId} access={access} />
        </Suspense>
      )}
    </div>
  );
}

function matches(person: CompanyPerson, q: string) {
  if (!q) return true;
  const needle = q.trim().toLowerCase();
  return [person.fullName, person.email, person.employeeNumber, person.jobTitleName].some((v) =>
    v?.toLowerCase().includes(needle),
  );
}

function PeopleSection({ access }: { access: CompanyAccess }) {
  const { t } = usePreferences();
  const search = Route.useSearch();
  const navigate = useNavigate({ from: Route.fullPath });
  const { data: people } = useSuspenseQuery(peopleQueryOptions(access.companyId));
  const { data: jobTitles } = useSuspenseQuery(jobTitlesQueryOptions(access.companyId));
  const [action, setAction] = useState<RequestAction | null>(null);

  const canEmployees = access.can("employees.view");
  const canRequests = access.can("requests.view");
  const allowedTabs: Tab[] = [
    ...(canEmployees ? (["employees"] as const) : []),
    ...(canRequests ? (["requests"] as const) : []),
    ...(canEmployees ? (["archived"] as const) : []),
  ];
  const tab: Tab = search.tab && allowedTabs.includes(search.tab) ? search.tab : allowedTabs[0]!;
  const q = search.q ?? "";

  const groups = useMemo(() => {
    const employees = people.filter(
      (p) =>
        (p.status === "active" || p.status === "inactive") &&
        (!search.status || p.status === search.status) &&
        matches(p, q),
    );
    return {
      employees,
      pending: people.filter((p) => p.status === "pending" && matches(p, q)),
      rejected: people.filter((p) => p.status === "rejected" && matches(p, q)),
      archived: people.filter((p) => p.status === "archived" && matches(p, q)),
      pendingTotal: people.filter((p) => p.status === "pending").length,
    };
  }, [people, q, search.status]);

  const setSearch = (patch: { [K in keyof EmployeesSearch]?: EmployeesSearch[K] | undefined }) =>
    navigate({
      search: (prev) => {
        const next: Record<string, unknown> = { ...prev, ...patch };
        for (const key of Object.keys(next)) if (next[key] === undefined) delete next[key];
        return next as EmployeesSearch;
      },
      replace: true,
    });

  return (
    <Card className="shadow-card">
      <CardContent className="p-3 sm:p-5">
        <Tabs value={tab} onValueChange={(v) => setSearch({ tab: v as Tab })}>
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <TabsList className="w-full justify-start overflow-x-auto sm:w-auto">
              {canEmployees && (
                <TabsTrigger value="employees">{t.employees.tabEmployees}</TabsTrigger>
              )}
              {canRequests && (
                <TabsTrigger value="requests" className="gap-1.5">
                  {t.employees.tabRequests}
                  {groups.pendingTotal > 0 && (
                    <Badge className="h-5 min-w-5 justify-center rounded-full bg-gold px-1.5 text-[11px] text-accent-foreground">
                      {groups.pendingTotal}
                    </Badge>
                  )}
                </TabsTrigger>
              )}
              {canEmployees && (
                <TabsTrigger value="archived">{t.employees.tabArchived}</TabsTrigger>
              )}
            </TabsList>
            <div className="flex flex-col gap-2 sm:flex-row">
              <div className="relative sm:w-72">
                <Search className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  value={q}
                  onChange={(e) => setSearch({ q: e.target.value || undefined })}
                  placeholder={t.employees.search}
                  aria-label={t.employees.search}
                  className="h-10 ps-9"
                />
              </div>
              {tab === "employees" && (
                <Select
                  value={search.status ?? "all"}
                  onValueChange={(v) =>
                    setSearch({ status: v === "all" ? undefined : (v as StatusFilter) })
                  }
                >
                  <SelectTrigger className="h-10 sm:w-40" aria-label={t.employees.colStatus}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">{t.employees.filterAll}</SelectItem>
                    <SelectItem value="active">{t.status.active}</SelectItem>
                    <SelectItem value="inactive">{t.status.inactive}</SelectItem>
                  </SelectContent>
                </Select>
              )}
            </div>
          </div>

          {canEmployees && (
            <TabsContent value="employees" className="mt-4">
              <PeopleList
                people={groups.employees}
                access={access}
                empty={<EmptyState icon={<Users />} message={t.employees.empty} />}
              />
            </TabsContent>
          )}

          {canRequests && (
            <TabsContent value="requests" className="mt-4 space-y-6">
              {groups.pending.length === 0 ? (
                <EmptyState icon={<Inbox />} message={t.employees.emptyRequests} />
              ) : (
                <ul className="divide-y rounded-lg border">
                  {groups.pending.map((p) => (
                    <RequestRow key={p.memberId} person={p} access={access} onAction={setAction} />
                  ))}
                </ul>
              )}
              {groups.rejected.length > 0 && (
                <Collapsible>
                  <CollapsibleTrigger asChild>
                    <Button variant="ghost" size="sm" className="text-muted-foreground">
                      {t.employees.rejectedHistory} ({groups.rejected.length})
                    </Button>
                  </CollapsibleTrigger>
                  <CollapsibleContent className="mt-2">
                    <PeopleList people={groups.rejected} access={access} empty={null} />
                  </CollapsibleContent>
                </Collapsible>
              )}
            </TabsContent>
          )}

          {canEmployees && (
            <TabsContent value="archived" className="mt-4">
              <PeopleList
                people={groups.archived}
                access={access}
                empty={<EmptyState icon={<Archive />} message={t.employees.emptyArchived} />}
              />
            </TabsContent>
          )}
        </Tabs>
      </CardContent>

      <RequestDecisionDialogs
        action={action}
        onClose={() => setAction(null)}
        access={access}
        jobTitles={jobTitles}
      />
    </Card>
  );
}

function PeopleList({
  people,
  access,
  empty,
}: {
  people: CompanyPerson[];
  access: CompanyAccess;
  empty: ReactNode;
}) {
  const { t, lang } = usePreferences();
  if (people.length === 0) return <>{empty}</>;
  return (
    <div className="overflow-hidden rounded-lg border">
      <div className="hidden grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_7rem_minmax(0,1fr)_1.5rem] gap-4 border-b bg-muted/50 px-4 py-2.5 text-xs font-medium text-muted-foreground md:grid">
        <span>{t.employees.colName}</span>
        <span>{t.employees.colJobTitle}</span>
        <span>{t.employees.colStatus}</span>
        <span>{t.employees.colSince}</span>
        <span />
      </div>
      <ul className="divide-y">
        {people.map((p) => {
          const name = displayName(p, t.employees.unnamed);
          return (
            <li key={p.memberId}>
              <Link
                to="/employees/$memberId"
                params={{ memberId: p.memberId }}
                className="flex items-center gap-3 px-3 py-3 transition-colors hover:bg-muted/50 md:grid md:grid-cols-[minmax(0,2.2fr)_minmax(0,1.3fr)_7rem_minmax(0,1fr)_1.5rem] md:gap-4 md:px-4"
              >
                <span className="flex min-w-0 flex-1 items-center gap-3">
                  <PersonAvatar name={p.fullName} email={p.email} avatarUrl={p.avatarUrl} />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-sm font-medium">{name}</span>
                      {p.memberId === access.memberId && (
                        <Badge variant="secondary" className="h-5 px-1.5 text-[11px]">
                          {t.employees.you}
                        </Badge>
                      )}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground" dir="auto">
                      <span className="md:hidden">
                        {p.role === "owner"
                          ? t.roles.owner
                          : (p.jobTitleName ?? t.employees.noJobTitle)}
                      </span>
                      <span className="hidden md:inline">{p.email}</span>
                    </span>
                  </span>
                </span>
                <span className="hidden truncate text-sm md:block">
                  {p.role === "owner" ? (
                    <span className="font-medium text-primary">{t.roles.owner}</span>
                  ) : (
                    (p.jobTitleName ?? (
                      <span className="text-muted-foreground">{t.employees.noJobTitle}</span>
                    ))
                  )}
                </span>
                <span>
                  <StatusBadge status={p.status} />
                </span>
                <span className="hidden text-sm text-muted-foreground md:block">
                  {formatDate(p.hireDate ?? p.decidedAt ?? p.createdAt, lang)}
                </span>
                <ChevronLeft className="hidden size-4 text-muted-foreground md:block ltr:rotate-180" />
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function RequestRow({
  person,
  access,
  onAction,
}: {
  person: CompanyPerson;
  access: CompanyAccess;
  onAction: (action: RequestAction) => void;
}) {
  const { t, fmt, lang } = usePreferences();
  const name = displayName(person, t.employees.unnamed);
  const canDecide = access.can("requests.approve") && person.memberId !== access.memberId;
  return (
    <li className="flex flex-col gap-3 p-3 sm:flex-row sm:items-center sm:justify-between sm:px-4">
      <Link
        to="/employees/$memberId"
        params={{ memberId: person.memberId }}
        className="flex min-w-0 items-center gap-3 hover:opacity-80"
      >
        <PersonAvatar name={person.fullName} email={person.email} avatarUrl={person.avatarUrl} />
        <span className="min-w-0">
          <span className="block truncate text-sm font-medium">{name}</span>
          <span className="block truncate text-xs text-muted-foreground">
            <span dir="ltr">{person.email}</span> ·{" "}
            {fmt(t.employees.requestedOn, {
              date: formatDate(person.requestedAt ?? person.createdAt, lang),
            })}
          </span>
        </span>
      </Link>
      {canDecide && (
        <div className="flex gap-2 sm:shrink-0">
          <Button
            size="sm"
            variant="hero"
            className="flex-1 sm:flex-none"
            onClick={() => onAction({ kind: "approve", memberId: person.memberId, name })}
          >
            <Check />
            {t.employees.approve}
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="flex-1 text-destructive hover:text-destructive sm:flex-none"
            onClick={() => onAction({ kind: "reject", memberId: person.memberId, name })}
          >
            <X />
            {t.employees.reject}
          </Button>
        </div>
      )}
    </li>
  );
}
