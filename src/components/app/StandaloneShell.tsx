import { LogOut } from "lucide-react";
import type { ReactNode } from "react";

import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { usePersistedPreferences } from "@/hooks/use-persisted-preferences";
import { useSignOut } from "@/hooks/use-sign-out";
import { usePreferences } from "@/lib/preferences";

/** Signed-in pages shown outside the company workspace (onboarding, waiting for approval). */
export function StandaloneShell({ children }: { children: ReactNode }) {
  const { t } = usePreferences();
  const { setLang, setTheme } = usePersistedPreferences();
  const signOut = useSignOut();

  return (
    <div className="min-h-screen bg-gradient-surface">
      <header className="flex items-center justify-between p-4 md:p-6">
        <Logo />
        <div className="flex items-center gap-1">
          <LanguageSwitcher onChange={setLang} />
          <ThemeSwitcher onChange={setTheme} />
          <Button variant="ghost" size="sm" onClick={() => void signOut()} className="gap-1.5">
            <LogOut className="rtl:rotate-180" />
            <span className="hidden sm:inline">{t.common.signOut}</span>
          </Button>
        </div>
      </header>
      <main className="flex justify-center px-4 pb-16 pt-6 md:pt-12">
        <div className="w-full max-w-lg animate-rise space-y-6">{children}</div>
      </main>
    </div>
  );
}
