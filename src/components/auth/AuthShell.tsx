import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";

import arches from "@/assets/dawami-arches.jpg";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { usePreferences } from "@/lib/preferences";

/** Split layout used by sign-in, sign-up and password pages. */
export function AuthShell({ children }: { children: ReactNode }) {
  const { t } = usePreferences();

  return (
    <div className="grid min-h-screen bg-background lg:grid-cols-[1.05fr_1fr]">
      <aside className="relative hidden overflow-hidden bg-hero text-hero-foreground lg:block">
        <img
          src={arches}
          alt=""
          width={1024}
          height={1280}
          className="absolute inset-0 h-full w-full object-cover opacity-90"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-hero via-hero/40 to-transparent" />
        <div className="relative flex h-full flex-col justify-between p-10">
          <Link to="/" className="w-fit">
            <Logo wordmarkClassName="text-hero-foreground" />
          </Link>
          <blockquote className="max-w-md animate-rise">
            <p className="font-display text-3xl font-medium leading-snug">
              {t.auth.sidePanelQuote}
            </p>
            <footer className="mt-4 text-sm text-hero-foreground/70">{t.common.tagline}</footer>
          </blockquote>
        </div>
      </aside>

      <main className="flex flex-col">
        <div className="flex items-center justify-between p-4 md:p-6">
          <Link to="/" className="lg:invisible">
            <Logo />
          </Link>
          <div className="flex items-center gap-1">
            <LanguageSwitcher />
            <ThemeSwitcher />
          </div>
        </div>
        <div className="flex flex-1 items-center justify-center px-4 pb-12 md:px-8">
          <div className="w-full max-w-md animate-rise">{children}</div>
        </div>
      </main>
    </div>
  );
}
