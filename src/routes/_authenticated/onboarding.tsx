import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute, redirect, useNavigate } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Building2, CircleAlert, Loader2, UserPlus } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { JoinCompanyForm } from "@/components/app/JoinCompanyForm";
import { StandaloneShell } from "@/components/app/StandaloneShell";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useProfilePreferenceSync } from "@/hooks/use-profile-preference-sync";
import { accessDestination } from "@/lib/access";
import { rememberActiveCompany } from "@/lib/active-company";
import type { Language } from "@/lib/i18n/messages";
import { usePreferences } from "@/lib/preferences";
import { DEFAULT_TIMEZONE, TIMEZONES, type Timezone } from "@/lib/timezones";
import { createCompany } from "@/lib/workspace.functions";
import { workspaceQueryOptions } from "@/lib/workspace.queries";

type OnboardingTab = "create" | "join";

export const Route = createFileRoute("/_authenticated/onboarding")({
  validateSearch: (search: Record<string, unknown>): { tab?: OnboardingTab } =>
    search["tab"] === "join" || search["tab"] === "create" ? { tab: search["tab"] } : {},
  head: () => ({
    meta: [
      { title: "Set up your company · DAWAMI" },
      { name: "description", content: "Create your company workspace or join one on DAWAMI." },
      { property: "og:title", content: "Set up your company · DAWAMI" },
      {
        property: "og:description",
        content: "Create your company workspace or join one on DAWAMI.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  loader: async ({ context }) => {
    const workspace = await context.queryClient.fetchQuery(workspaceQueryOptions());
    const destination = accessDestination(workspace.memberships);
    if (destination === "app") throw redirect({ to: "/dashboard" });
    if (destination === "pending") throw redirect({ to: "/pending" });
  },
  component: OnboardingPage,
});

function OnboardingPage() {
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions());
  useProfilePreferenceSync(workspace);
  const { t, fmt } = usePreferences();
  const { tab = "create" } = Route.useSearch();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const notices = workspace.memberships.flatMap((m) => {
    const template =
      m.status === "rejected"
        ? t.onboarding.rejectedNotice
        : m.status === "inactive"
          ? t.onboarding.inactiveNotice
          : m.status === "archived"
            ? t.onboarding.archivedNotice
            : null;
    return template ? [{ id: m.memberId, text: fmt(template, { company: m.companyName }) }] : [];
  });

  return (
    <StandaloneShell>
      <div className="space-y-3 text-center">
        <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-gradient-brand text-primary-foreground shadow-elegant">
          {tab === "join" ? <UserPlus className="size-7" /> : <Building2 className="size-7" />}
        </span>
        <h1 className="text-3xl font-semibold">
          {tab === "join" ? t.onboarding.joinTitle : t.onboarding.title}
        </h1>
        <p className="text-sm text-muted-foreground">
          {tab === "join" ? t.onboarding.joinSubtitle : t.onboarding.subtitle}
        </p>
      </div>

      {notices.length > 0 && (
        <div className="space-y-2">
          {notices.map((n) => (
            <p
              key={n.id}
              role="status"
              className="flex items-start gap-2 rounded-lg border border-destructive/25 bg-destructive/5 px-4 py-3 text-sm text-destructive"
            >
              <CircleAlert className="mt-0.5 size-4 shrink-0" />
              {n.text}
            </p>
          ))}
        </div>
      )}

      <Tabs
        value={tab}
        onValueChange={(v) =>
          navigate({ to: "/onboarding", search: { tab: v as OnboardingTab }, replace: true })
        }
      >
        <TabsList className="grid w-full grid-cols-2">
          <TabsTrigger value="create">{t.onboarding.createTab}</TabsTrigger>
          <TabsTrigger value="join">{t.onboarding.joinTab}</TabsTrigger>
        </TabsList>
        <TabsContent value="create" className="mt-4">
          <CreateCompanyCard />
        </TabsContent>
        <TabsContent value="join" className="mt-4">
          <Card className="shadow-card">
            <CardContent className="p-6">
              <JoinCompanyForm
                autoFocus
                onJoined={async ({ companyName }) => {
                  if (companyName)
                    toast.success(fmt(t.onboarding.joinSent, { company: companyName }));
                  await queryClient.invalidateQueries({ queryKey: ["workspace"] });
                  navigate({ to: "/pending", replace: true });
                }}
              />
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </StandaloneShell>
  );
}

function CreateCompanyCard() {
  const { t, lang } = usePreferences();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const create = useServerFn(createCompany);

  const [name, setName] = useState("");
  const [timezone, setTimezone] = useState<Timezone>(DEFAULT_TIMEZONE);
  const [defaultLanguage, setDefaultLanguage] = useState<Language>(lang);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const trimmed = name.trim();
    if (trimmed.length < 2 || trimmed.length > 120) return setError(t.onboarding.nameInvalid);
    setBusy(true);
    try {
      const { companyId } = await create({ data: { name: trimmed, timezone, defaultLanguage } });
      rememberActiveCompany(companyId);
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      navigate({ to: "/dashboard", replace: true });
    } catch {
      toast.error(t.common.genericError);
      setBusy(false);
    }
  }

  return (
    <Card className="shadow-card">
      <CardContent className="p-6">
        <form onSubmit={onSubmit} className="space-y-5" noValidate>
          <div className="space-y-2">
            <Label htmlFor="company-name">{t.onboarding.companyName}</Label>
            <Input
              id="company-name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={t.onboarding.companyNamePlaceholder}
              maxLength={120}
              className="h-11"
              autoFocus
            />
          </div>
          <div className="grid gap-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label>{t.onboarding.timezone}</Label>
              <Select value={timezone} onValueChange={(v) => setTimezone(v as Timezone)}>
                <SelectTrigger className="h-11" dir="ltr">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent dir="ltr">
                  {TIMEZONES.map((tz) => (
                    <SelectItem key={tz} value={tz}>
                      {tz.replace(/_/g, " ")}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label>{t.onboarding.defaultLanguage}</Label>
              <Select
                value={defaultLanguage}
                onValueChange={(v) => setDefaultLanguage(v as Language)}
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
          </div>

          {error && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
            {busy && <Loader2 className="animate-spin" />}
            {busy ? t.onboarding.creating : t.onboarding.create}
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
