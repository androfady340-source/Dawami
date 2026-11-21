import { useQueryClient, useSuspenseQuery } from "@tanstack/react-query";
import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { Loader2, Monitor, Moon, Sun } from "lucide-react";
import { useState, type FormEvent } from "react";
import { toast } from "sonner";

import { PageHeader } from "@/components/app/PageHeader";
import { initialsFor } from "@/components/app/UserMenu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group";
import { usePersistedPreferences } from "@/hooks/use-persisted-preferences";
import type { Language } from "@/lib/i18n/messages";
import { usePreferences, type ThemePreference } from "@/lib/preferences";
import { updateProfile } from "@/lib/workspace.functions";
import { workspaceQueryOptions } from "@/lib/workspace.queries";

export const Route = createFileRoute("/_authenticated/_app/profile")({
  head: () => ({
    meta: [
      { title: "My profile · DAWAMI" },
      { name: "description", content: "Your DAWAMI profile and preferences." },
      { property: "og:title", content: "My profile · DAWAMI" },
      { property: "og:description", content: "Your DAWAMI profile and preferences." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { t, lang, theme } = usePreferences();
  const { data: workspace } = useSuspenseQuery(workspaceQueryOptions());
  const { setLang, setTheme } = usePersistedPreferences();
  const save = useServerFn(updateProfile);
  const queryClient = useQueryClient();

  const [fullName, setFullName] = useState(workspace.profile.fullName ?? "");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await save({ data: { fullName: fullName.trim() || null } });
      await queryClient.invalidateQueries({ queryKey: ["workspace"] });
      toast.success(t.common.saved);
    } catch {
      toast.error(t.common.genericError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <PageHeader title={t.profile.title} subtitle={t.profile.subtitle} />

      <div className="space-y-6">
        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">{t.profile.details}</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={onSubmit} className="space-y-5">
              <div className="flex items-center gap-4">
                <Avatar className="size-16">
                  {workspace.profile.avatarUrl && (
                    <AvatarImage src={workspace.profile.avatarUrl} alt="" />
                  )}
                  <AvatarFallback className="bg-gradient-brand text-lg font-semibold text-primary-foreground">
                    {initialsFor(workspace.profile.fullName, workspace.user.email)}
                  </AvatarFallback>
                </Avatar>
                <div className="min-w-0">
                  <p className="truncate font-medium">{workspace.profile.fullName || "—"}</p>
                  <p className="truncate text-sm text-muted-foreground" dir="ltr">
                    {workspace.user.email}
                  </p>
                </div>
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="full-name">{t.profile.fullName}</Label>
                  <Input
                    id="full-name"
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    maxLength={120}
                    autoComplete="name"
                    className="h-11"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">{t.profile.email}</Label>
                  <Input
                    id="email"
                    value={workspace.user.email ?? ""}
                    readOnly
                    disabled
                    dir="ltr"
                    className="h-11"
                  />
                </div>
              </div>
              <div className="flex justify-end">
                <Button type="submit" variant="hero" disabled={busy}>
                  {busy && <Loader2 className="animate-spin" />}
                  {busy ? t.common.saving : t.common.save}
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="shadow-card">
          <CardHeader>
            <CardTitle className="text-base">{t.profile.preferences}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            <div className="space-y-2.5">
              <Label>{t.profile.language}</Label>
              <ToggleGroup
                type="single"
                value={lang}
                onValueChange={(v) => v && setLang(v as Language)}
                variant="outline"
                className="justify-start"
              >
                <ToggleGroupItem value="ar" className="px-5" lang="ar">
                  {t.common.arabic}
                </ToggleGroupItem>
                <ToggleGroupItem value="en" className="px-5" lang="en">
                  {t.common.english}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
            <div className="space-y-2.5">
              <Label>{t.profile.theme}</Label>
              <ToggleGroup
                type="single"
                value={theme}
                onValueChange={(v) => v && setTheme(v as ThemePreference)}
                variant="outline"
                className="justify-start"
              >
                <ToggleGroupItem value="light" className="gap-2 px-4">
                  <Sun className="size-4" />
                  {t.common.light}
                </ToggleGroupItem>
                <ToggleGroupItem value="dark" className="gap-2 px-4">
                  <Moon className="size-4" />
                  {t.common.dark}
                </ToggleGroupItem>
                <ToggleGroupItem value="system" className="gap-2 px-4">
                  <Monitor className="size-4" />
                  {t.common.system}
                </ToggleGroupItem>
              </ToggleGroup>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
