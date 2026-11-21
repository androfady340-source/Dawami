import { useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, Building2, Clock, Globe2, CalendarDays, UserRound, Users } from "lucide-react";

import { PageHeader } from "@/components/app/PageHeader";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useActiveCompany } from "@/lib/active-company";
import { usePreferences } from "@/lib/preferences";
import { companyQueryOptions, workspaceQueryOptions } from "@/lib/workspace.queries";

export const Route = createFileRoute("/_authenticated/_app/dashboard")({
  head: () => ({
    meta: [
      { title: "Overview · DAWAMI" },
      { name: "description", content: "Your DAWAMI workspace overview." },
      { property: "og:title", content: "Overview · DAWAMI" },
      { property: "og:description", content: "Your DAWAMI workspace overview." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: DashboardPage,
});

function DashboardPage() {
  const { t, fmt, lang } = usePreferences();
  const { active } = useActiveCompany();
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions());
  const { data: details } = useSuspenseQuery(companyQueryOptions(active.companyId));

  const firstName = workspace.profile.fullName?.trim().split(/\s+/)[0];
  const role = details.role ?? active.role;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title={
          firstName ? fmt(t.dashboard.greeting, { name: firstName }) : t.dashboard.greetingFallback
        }
        subtitle={t.dashboard.subtitle}
      />

      <div className="grid gap-5 md:grid-cols-3">
        <Card className="relative overflow-hidden border-0 bg-hero text-hero-foreground shadow-elegant md:col-span-2">
          <div
            className="pattern-lattice absolute inset-0 text-hero-foreground opacity-40"
            aria-hidden="true"
          />
          <div
            className="absolute -end-16 -top-16 size-56 rounded-full bg-gold/25 blur-3xl"
            aria-hidden="true"
          />
          <CardContent className="relative flex h-full flex-col justify-between gap-8 p-6 md:p-8">
            <div className="flex items-center gap-3 text-hero-foreground/70">
              <Building2 className="size-5" />
              <span className="text-sm">{t.dashboard.companyCard}</span>
            </div>
            <div className="space-y-3">
              <h3 className="font-display text-3xl font-semibold md:text-4xl">
                {details.company.name}
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm text-hero-foreground/70">{t.dashboard.yourRole}:</span>
                <Badge className="bg-gradient-gold text-gold-foreground">{t.roles[role]}</Badge>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2 text-sm font-medium text-muted-foreground">
              <Users className="size-4" />
              {t.dashboard.teamCard}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="font-display text-5xl font-semibold text-primary">
              {details.memberCount.toLocaleString(lang === "ar" ? "ar-EG" : "en-US")}
            </p>
            <p className="mt-2 text-sm text-muted-foreground">
              {fmt(t.dashboard.teamCount, {
                count: details.memberCount.toLocaleString(lang === "ar" ? "ar-EG" : "en-US"),
              })}
            </p>
          </CardContent>
        </Card>

        <Card className="shadow-card md:col-span-3">
          <CardHeader>
            <CardTitle className="text-base">{t.dashboard.settingsCard}</CardTitle>
          </CardHeader>
          <CardContent className="grid gap-4 sm:grid-cols-3">
            <SettingStat
              icon={Clock}
              label={t.dashboard.timezone}
              value={details.settings.timezone.replace(/_/g, " ")}
              ltr
            />
            <SettingStat
              icon={Globe2}
              label={t.dashboard.defaultLanguage}
              value={details.settings.defaultLanguage === "ar" ? t.common.arabic : t.common.english}
            />
            <SettingStat
              icon={CalendarDays}
              label={t.dashboard.weekStart}
              value={t.days[details.settings.weekStartDay] ?? ""}
            />
          </CardContent>
        </Card>
      </div>

      <section className="mt-10 space-y-4">
        <h3 className="text-lg font-semibold">{t.dashboard.nextSteps}</h3>
        <div className="grid gap-4 md:grid-cols-2">
          <NextStep
            icon={UserRound}
            title={t.dashboard.stepProfile}
            body={t.dashboard.stepProfileBody}
            to="/profile"
            cta={t.dashboard.open}
          />
          <NextStep
            icon={Building2}
            title={t.dashboard.stepCompany}
            body={t.dashboard.stepCompanyBody}
            to="/company"
            cta={t.dashboard.open}
          />
        </div>
      </section>
    </div>
  );
}

function SettingStat({
  icon: Icon,
  label,
  value,
  ltr,
}: {
  icon: typeof Clock;
  label: string;
  value: string;
  ltr?: boolean;
}) {
  return (
    <div className="flex items-center gap-3 rounded-lg bg-muted/60 p-4">
      <span className="flex size-10 items-center justify-center rounded-lg bg-accent text-accent-foreground">
        <Icon className="size-5" />
      </span>
      <div className="min-w-0">
        <p className="text-xs text-muted-foreground">{label}</p>
        <p className="truncate font-medium" dir={ltr ? "ltr" : undefined}>
          {value}
        </p>
      </div>
    </div>
  );
}

function NextStep({
  icon: Icon,
  title,
  body,
  to,
  cta,
}: {
  icon: typeof Clock;
  title: string;
  body: string;
  to: "/profile" | "/company";
  cta: string;
}) {
  return (
    <Card className="group shadow-card transition-shadow hover:shadow-elegant">
      <CardContent className="flex items-center gap-4 p-5">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
          <Icon className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="font-medium">{title}</p>
          <p className="text-sm text-muted-foreground">{body}</p>
        </div>
        <Button asChild variant="ghost" size="sm" className="gap-1">
          <Link to={to}>
            {cta}
            <ArrowRight className="rtl:rotate-180" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
