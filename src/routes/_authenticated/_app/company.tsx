import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Lock } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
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
import { useActiveCompany } from "@/lib/active-company";
import type { Language } from "@/lib/i18n/messages";
import { canManageCompanySettings } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";
import { TIMEZONES, type Timezone } from "@/lib/timezones";
import { getCompanyDetails, updateCompany } from "@/lib/workspace.functions";
import { companyQueryOptions } from "@/lib/workspace.queries";

export const Route = createFileRoute("/_authenticated/_app/company")({
  head: () => ({
    meta: [
      { title: "Company settings · DAWAMI" },
      { name: "description", content: "Manage your company details and defaults on DAWAMI." },
      { property: "og:title", content: "Company settings · DAWAMI" },
      {
        property: "og:description",
        content: "Manage your company details and defaults on DAWAMI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: CompanyPage,
});

function CompanyPage() {
  const { active } = useActiveCompany();
  const { data } = useSuspenseQuery(companyQueryOptions(active.companyId));
  // Remount the form when switching companies so fields reset.
  return <CompanyForm key={active.companyId} details={data} />;
}

type CompanyDetails = Awaited<ReturnType<typeof getCompanyDetails>>;

function CompanyForm({ details }: { details: CompanyDetails }) {
  const { t } = usePreferences();
  const queryClient = useQueryClient();
  const save = useServerFn(updateCompany);
  const canEdit = canManageCompanySettings(details.role);

  const [name, setName] = useState(details.company.name);
  const [defaultLanguage, setDefaultLanguage] = useState<Language>(
    details.settings.defaultLanguage,
  );
  const [timezone, setTimezone] = useState<string>(details.settings.timezone);
  const [weekStartDay, setWeekStartDay] = useState<number>(details.settings.weekStartDay);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    setName(details.company.name);
  }, [details.company.name]);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    if (!canEdit) return;
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 120) return setError(t.onboarding.nameInvalid);
    setBusy(true);
    try {
      await save({
        data: {
          companyId: details.company.id,
          name: trimmed,
          defaultLanguage,
          timezone: timezone as Timezone,
          weekStartDay,
        },
      });
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["company", details.company.id] }),
        queryClient.invalidateQueries({ queryKey: ["workspace"] }),
      ]);
      toast.success(t.common.saved);
    } catch (err) {
      const message =
        err instanceof Error && err.message === "FORBIDDEN"
          ? t.common.forbidden
          : t.common.genericError;
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  const timezoneOptions: string[] = (TIMEZONES as readonly string[]).includes(timezone)
    ? [...TIMEZONES]
    : [timezone, ...TIMEZONES];

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader
        title={t.company.title}
        subtitle={t.company.subtitle}
        actions={
          !canEdit && (
            <Badge variant="secondary" className="gap-1.5 self-start">
              <Lock className="size-3" />
              {t.common.readOnly}
            </Badge>
          )
        }
      />

      {!canEdit && (
        <p className="mb-6 rounded-lg border border-dashed bg-muted/50 px-4 py-3 text-sm text-muted-foreground">
          {t.company.ownerOnly}
        </p>
      )}

      <form onSubmit={onSubmit} className="space-y-6">
        <fieldset disabled={!canEdit || busy} className="space-y-6">
          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-base">{t.company.details}</CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              <Label htmlFor="company-name">{t.company.name}</Label>
              <Input
                id="company-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={120}
                className="h-11"
              />
            </CardContent>
          </Card>

          <Card className="shadow-card">
            <CardHeader>
              <CardTitle className="text-base">{t.company.defaults}</CardTitle>
              <CardDescription>{t.company.subtitle}</CardDescription>
            </CardHeader>
            <CardContent className="grid gap-5 sm:grid-cols-3">
              <div className="space-y-2">
                <Label>{t.company.defaultLanguage}</Label>
                <Select
                  value={defaultLanguage}
                  onValueChange={(v) => setDefaultLanguage(v as Language)}
                  disabled={!canEdit}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="ar">{t.common.arabic}</SelectItem>
                    <SelectItem value="en">{t.common.english}</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.company.timezone}</Label>
                <Select value={timezone} onValueChange={setTimezone} disabled={!canEdit}>
                  <SelectTrigger className="h-11" dir="ltr">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent dir="ltr">
                    {timezoneOptions.map((tz) => (
                      <SelectItem key={tz} value={tz}>
                        {tz.replace(/_/g, " ")}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>{t.company.weekStart}</Label>
                <Select
                  value={String(weekStartDay)}
                  onValueChange={(v) => setWeekStartDay(Number(v))}
                  disabled={!canEdit}
                >
                  <SelectTrigger className="h-11">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {t.days.map((day, index) => (
                      <SelectItem key={day} value={String(index)}>
                        {day}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>
        </fieldset>

        {error && (
          <p
            role="alert"
            className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
          >
            {error}
          </p>
        )}

        {canEdit && (
          <div className="flex justify-end">
            <Button type="submit" variant="hero" size="lg" disabled={busy}>
              {busy && <Loader2 className="animate-spin" />}
              {busy ? t.common.saving : t.common.save}
            </Button>
          </div>
        )}
      </form>
    </div>
  );
}
