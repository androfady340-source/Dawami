import { useRouterState } from "@tanstack/react-router";

import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { UserMenu } from "@/components/app/UserMenu";
import { Separator } from "@/components/ui/separator";
import { SidebarTrigger } from "@/components/ui/sidebar";
import { usePersistedPreferences } from "@/hooks/use-persisted-preferences";
import { useActiveCompany } from "@/lib/active-company";
import { NAV_GROUPS } from "@/lib/navigation";
import { usePreferences } from "@/lib/preferences";
import type { Workspace } from "@/lib/workspace.functions";

export function AppHeader({ workspace }: { workspace: Workspace }) {
  const { t } = usePreferences();
  const { active } = useActiveCompany();
  const { setLang, setTheme } = usePersistedPreferences();
  const pathname = useRouterState({ select: (s) => s.location.pathname });

  const current = NAV_GROUPS.flatMap((g) => g.items).find(
    (item) => pathname === item.to || pathname.startsWith(`${item.to}/`),
  );

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b bg-background/80 px-4 backdrop-blur-md md:px-6">
      <SidebarTrigger className="-ms-1 rtl:rotate-180" aria-label={t.common.toggleSidebar} />
      <Separator orientation="vertical" className="h-5" />
      <div className="min-w-0 flex-1">
        <p className="truncate text-xs text-muted-foreground">{active.companyName}</p>
        <h1 className="truncate text-base font-semibold leading-tight">
          {current
            ? t.nav[current.label]
            : pathname.startsWith("/join")
              ? t.nav.join
              : t.common.appName}
        </h1>
      </div>
      <div className="flex items-center gap-1">
        <LanguageSwitcher onChange={setLang} />
        <ThemeSwitcher onChange={setTheme} />
        <UserMenu
          fullName={workspace.profile.fullName}
          email={workspace.user.email}
          avatarUrl={workspace.profile.avatarUrl}
          role={active.role}
          isPlatformOwner={workspace.isPlatformOwner}
        />
      </div>
    </header>
  );
}
