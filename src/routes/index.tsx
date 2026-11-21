import { createFileRoute, Link } from "@tanstack/react-router";
import { Globe2, ShieldCheck, Users } from "lucide-react";
import { useEffect, useState } from "react";

import arches from "@/assets/dawami-arches.jpg";
import { Logo } from "@/components/brand/Logo";
import { LanguageSwitcher } from "@/components/LanguageSwitcher";
import { ThemeSwitcher } from "@/components/ThemeSwitcher";
import { Button } from "@/components/ui/button";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "DAWAMI · دوامي — Workforce management for every company" },
      {
        name: "description",
        content:
          "DAWAMI gives every company its own secure workspace with clear roles. Arabic first, English ready.",
      },
      { property: "og:title", content: "DAWAMI · دوامي" },
      {
        property: "og:description",
        content: "Secure, multi-company workforce management — Arabic first, English ready.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

function Index() {
  const { t } = usePreferences();
  const [signedIn, setSignedIn] = useState(false);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => setSignedIn(Boolean(data.session)));
    const { data } = supabase.auth.onAuthStateChange((_e, session) =>
      setSignedIn(Boolean(session)),
    );
    return () => data.subscription.unsubscribe();
  }, []);

  const pillars = [
    {
      icon: ShieldCheck,
      title: t.landing.pillarIsolationTitle,
      body: t.landing.pillarIsolationBody,
    },
    { icon: Users, title: t.landing.pillarRolesTitle, body: t.landing.pillarRolesBody },
    { icon: Globe2, title: t.landing.pillarArabicTitle, body: t.landing.pillarArabicBody },
  ];

  return (
    <div className="relative min-h-screen overflow-hidden bg-hero text-hero-foreground">
      <img
        src={arches}
        alt=""
        width={1024}
        height={1280}
        className="absolute inset-0 h-full w-full object-cover opacity-50"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-hero/60 via-hero/80 to-hero" />

      <div className="relative mx-auto flex min-h-screen max-w-6xl flex-col px-4 md:px-8">
        <header className="flex items-center justify-between py-5">
          <Logo wordmarkClassName="text-hero-foreground" />
          <div className="flex items-center gap-1.5">
            <LanguageSwitcher variant="heroOutline" />
            <ThemeSwitcher variant="heroOutline" />
            {signedIn ? (
              <Button asChild variant="gold" size="sm">
                <Link to="/dashboard">{t.landing.openDashboard}</Link>
              </Button>
            ) : (
              <Button asChild variant="heroOutline" size="sm">
                <Link to="/auth" search={{ mode: "signin" }}>
                  {t.landing.signIn}
                </Link>
              </Button>
            )}
          </div>
        </header>

        <main className="flex flex-1 flex-col justify-center py-16">
          <div className="max-w-2xl animate-rise space-y-6">
            <p className="text-sm font-medium text-gold">{t.landing.eyebrow}</p>
            <h1 className="font-display text-4xl font-semibold leading-tight md:text-6xl">
              {t.landing.title}
            </h1>
            <p className="text-lg leading-relaxed text-hero-foreground/75">{t.landing.subtitle}</p>
            <div className="flex flex-wrap gap-3 pt-2">
              {signedIn ? (
                <Button asChild variant="gold" size="xl">
                  <Link to="/dashboard">{t.landing.openDashboard}</Link>
                </Button>
              ) : (
                <>
                  <Button asChild variant="gold" size="xl">
                    <Link to="/auth" search={{ mode: "signup" }}>
                      {t.landing.getStarted}
                    </Link>
                  </Button>
                  <Button asChild variant="heroOutline" size="xl">
                    <Link to="/auth" search={{ mode: "signin" }}>
                      {t.landing.signIn}
                    </Link>
                  </Button>
                </>
              )}
            </div>
          </div>

          <div className="mt-16 grid gap-4 md:grid-cols-3">
            {pillars.map((p) => (
              <div
                key={p.title}
                className="rounded-xl border border-hero-foreground/15 bg-hero-foreground/5 p-5 backdrop-blur"
              >
                <p.icon className="size-5 text-gold" />
                <h2 className="mt-3 font-semibold">{p.title}</h2>
                <p className="mt-1 text-sm text-hero-foreground/70">{p.body}</p>
              </div>
            ))}
          </div>
        </main>
      </div>
    </div>
  );
}
