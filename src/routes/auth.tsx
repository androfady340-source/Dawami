import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { ArrowLeft, Building2, KeyRound, Loader2, MailCheck, UserPlus } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";

import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { supabase } from "@/integrations/supabase/client";
import { formatInviteCode, normalizeInviteCode } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

type AuthMode = "signin" | "signup" | "forgot";
type AccountType = "owner" | "employee";

interface AuthSearch {
  mode?: AuthMode;
  /** Invitation code from a shared sign-up link. */
  code?: string;
}

/** Look up which company an invitation code belongs to (null when invalid or turned off). */
async function lookupInvitationCode(raw: string): Promise<string | null> {
  const code = normalizeInviteCode(raw);
  if (code.length < 8 || code.length > 16) return null;
  const { data, error } = await supabase.rpc("check_invitation_code", { _code: code });
  if (error) throw error;
  return data?.[0]?.company_name ?? null;
}

export const Route = createFileRoute("/auth")({
  validateSearch: (search: Record<string, unknown>): AuthSearch => {
    const out: AuthSearch = {};
    const mode = search["mode"];
    if (mode === "signup" || mode === "forgot" || mode === "signin") out.mode = mode;
    const code = search["code"];
    if (typeof code === "string") {
      const normalized = normalizeInviteCode(code).slice(0, 16);
      if (normalized) out.code = normalized;
    }
    return out;
  },
  head: () => ({
    meta: [
      { title: "Sign in · DAWAMI | تسجيل الدخول · دوامي" },
      {
        name: "description",
        content: "Sign in or create your DAWAMI workforce management account.",
      },
      { property: "og:title", content: "Sign in · DAWAMI" },
      { property: "og:description", content: "Access your company's DAWAMI workspace." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AuthPage,
});

function AuthPage() {
  const { mode = "signin", code: linkCode } = Route.useSearch();
  const navigate = useNavigate();
  const { t, fmt, lang } = usePreferences();

  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState<null | "form">(null);
  const [error, setError] = useState<string | null>(null);
  const [sentTo, setSentTo] = useState<{
    kind: "confirm" | "reset";
    email: string;
    company?: string;
  } | null>(null);
  const [accountType, setAccountType] = useState<AccountType>(linkCode ? "employee" : "owner");
  const [inviteCode, setInviteCode] = useState(linkCode ? formatInviteCode(linkCode) : "");
  const [codeCompany, setCodeCompany] = useState<string | null>(null);

  // A shared sign-up link carries the code: show which company it belongs to.
  useEffect(() => {
    if (!linkCode) return;
    let cancelled = false;
    lookupInvitationCode(linkCode)
      .then((name) => !cancelled && setCodeCompany(name))
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [linkCode]);

  async function checkCodeOnBlur() {
    if (!inviteCode.trim()) return setCodeCompany(null);
    try {
      const name = await lookupInvitationCode(inviteCode);
      setCodeCompany(name);
      setError(name ? null : t.auth.invalidCode);
    } catch {
      setCodeCompany(null);
    }
  }

  // Already signed in (e.g. returning from an email link or OAuth) → go to the app.
  useEffect(() => {
    let cancelled = false;
    supabase.auth.getSession().then(({ data }) => {
      if (!cancelled && data.session) navigate({ to: "/dashboard", replace: true });
    });
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event === "SIGNED_IN" && session) navigate({ to: "/dashboard", replace: true });
    });
    return () => {
      cancelled = true;
      data.subscription.unsubscribe();
    };
  }, [navigate]);

  const setMode = (next: AuthMode) => {
    setError(null);
    setSentTo(null);
    navigate({
      to: "/auth",
      search: (prev) => ({ mode: next, ...(prev.code ? { code: prev.code } : {}) }),
      replace: true,
    });
  };

  const mapError = (code: string | undefined, message: string) => {
    if (code === "invalid_credentials") return t.auth.invalidCredentials;
    if (code === "email_not_confirmed") return t.auth.emailNotConfirmed;
    if (code === "user_already_exists" || code === "email_exists") return t.auth.alreadyRegistered;
    if (code === "weak_password") return t.auth.weakPassword;
    console.warn("auth error", code, message);
    return t.common.genericError;
  };

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    setBusy("form");
    try {
      if (mode === "signin") {
        const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
        if (error) return setError(mapError(error.code, error.message));
        navigate({ to: "/dashboard", replace: true });
      } else if (mode === "signup") {
        if (password.length < 8) return setError(t.auth.weakPassword);
        let invitation: { code: string; company: string } | null = null;
        if (accountType === "employee") {
          const code = normalizeInviteCode(inviteCode);
          if (!code) return setError(t.auth.codeRequired);
          let company: string | null = null;
          try {
            company = await lookupInvitationCode(code);
          } catch {
            return setError(t.common.genericError);
          }
          if (!company) return setError(t.auth.invalidCode);
          setCodeCompany(company);
          invitation = { code, company };
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            emailRedirectTo: `${window.location.origin}/auth`,
            data: {
              full_name: fullName.trim(),
              preferred_language: lang,
              // The database turns this into a pending join request once the email is confirmed.
              ...(invitation ? { invitation_code: invitation.code } : {}),
            },
          },
        });
        if (error) return setError(mapError(error.code, error.message));
        if (data.session) navigate({ to: "/dashboard", replace: true });
        else
          setSentTo({
            kind: "confirm",
            email: email.trim(),
            ...(invitation ? { company: invitation.company } : {}),
          });
      } else {
        const { error } = await supabase.auth.resetPasswordForEmail(email.trim(), {
          redirectTo: `${window.location.origin}/reset-password`,
        });
        if (error) return setError(mapError(error.code, error.message));
        setSentTo({ kind: "reset", email: email.trim() });
      }
    } finally {
      setBusy(null);
    }
  }

  if (sentTo) {
    return (
      <AuthShell>
        <div className="space-y-6 text-center">
          <span className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-accent text-accent-foreground">
            <MailCheck className="size-7" />
          </span>
          <div className="space-y-2">
            <h1 className="text-2xl font-semibold">{t.auth.checkEmailTitle}</h1>
            <p className="text-sm leading-relaxed text-muted-foreground">
              {sentTo.kind === "confirm" && sentTo.company
                ? fmt(t.auth.checkEmailEmployeeBody, {
                    email: sentTo.email,
                    company: sentTo.company,
                  })
                : fmt(sentTo.kind === "confirm" ? t.auth.checkEmailBody : t.auth.resetSentBody, {
                    email: sentTo.email,
                  })}
            </p>
          </div>
          <Button variant="outline" onClick={() => setMode("signin")}>
            {t.auth.backToSignIn}
          </Button>
        </div>
      </AuthShell>
    );
  }

  const title =
    mode === "signup"
      ? t.auth.signUpTitle
      : mode === "forgot"
        ? t.auth.forgotTitle
        : t.auth.signInTitle;
  const subtitle =
    mode === "signup"
      ? accountType === "employee"
        ? t.auth.signUpEmployeeSubtitle
        : t.auth.signUpSubtitle
      : mode === "forgot"
        ? t.auth.forgotSubtitle
        : t.auth.signInSubtitle;

  return (
    <AuthShell>
      <div className="space-y-7">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>

        {mode !== "forgot" && (
          <Tabs value={mode} onValueChange={(v) => setMode(v as AuthMode)}>
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="signin">{t.auth.signInTab}</TabsTrigger>
              <TabsTrigger value="signup">{t.auth.signUpTab}</TabsTrigger>
            </TabsList>
          </Tabs>
        )}

        <form onSubmit={onSubmit} className="space-y-4" noValidate>
          {mode === "signup" && (
            <div className="space-y-2">
              <span id="account-type-label" className="text-sm font-medium">
                {t.auth.accountTypeLabel}
              </span>
              <div
                role="radiogroup"
                aria-labelledby="account-type-label"
                className="grid grid-cols-2 gap-2"
              >
                {(
                  [
                    { value: "owner", label: t.auth.accountOwner, icon: Building2 },
                    { value: "employee", label: t.auth.accountEmployee, icon: UserPlus },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    role="radio"
                    aria-checked={accountType === opt.value}
                    onClick={() => {
                      setAccountType(opt.value);
                      setError(null);
                    }}
                    className={cn(
                      "flex items-center gap-2 rounded-lg border px-3 py-2.5 text-start text-sm font-medium transition-colors",
                      accountType === opt.value
                        ? "border-primary bg-primary/8 text-primary ring-1 ring-primary"
                        : "hover:bg-muted",
                    )}
                  >
                    <opt.icon className="size-4 shrink-0" />
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}
          {mode === "signup" && accountType === "employee" && (
            <div className="space-y-2">
              <Label htmlFor="invitationCode">{t.auth.invitationCode}</Label>
              <div className="relative">
                <KeyRound className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input
                  id="invitationCode"
                  dir="ltr"
                  value={inviteCode}
                  onChange={(e) => {
                    setInviteCode(e.target.value.toUpperCase());
                    setCodeCompany(null);
                  }}
                  onBlur={checkCodeOnBlur}
                  placeholder="ABCDE-FGHJK"
                  autoComplete="off"
                  maxLength={24}
                  required
                  className="h-11 ps-9 text-start font-mono tracking-widest"
                />
              </div>
              {codeCompany ? (
                <p className="text-xs font-medium text-success">
                  {fmt(t.auth.joiningCompany, { company: codeCompany })}
                </p>
              ) : (
                <p className="text-xs text-muted-foreground">{t.auth.invitationCodeHint}</p>
              )}
            </div>
          )}
          {mode === "signup" && (
            <div className="space-y-2">
              <Label htmlFor="fullName">{t.auth.fullName}</Label>
              <Input
                id="fullName"
                autoComplete="name"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                maxLength={120}
                required
                className="h-11"
              />
            </div>
          )}
          <div className="space-y-2">
            <Label htmlFor="email">{t.auth.email}</Label>
            <Input
              id="email"
              type="email"
              dir="ltr"
              autoComplete="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              className="h-11 text-start"
            />
          </div>
          {mode !== "forgot" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label htmlFor="password">{t.auth.password}</Label>
                {mode === "signin" && (
                  <button
                    type="button"
                    onClick={() => setMode("forgot")}
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    {t.auth.forgot}
                  </button>
                )}
              </div>
              <Input
                id="password"
                type="password"
                dir="ltr"
                autoComplete={mode === "signup" ? "new-password" : "current-password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                minLength={mode === "signup" ? 8 : undefined}
                required
                className="h-11"
              />
              {mode === "signup" && (
                <p className="text-xs text-muted-foreground">{t.auth.passwordHint}</p>
              )}
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {error}
            </p>
          )}

          <Button
            type="submit"
            variant="hero"
            size="xl"
            className="w-full"
            disabled={busy !== null}
          >
            {busy === "form" && <Loader2 className="animate-spin" />}
            {mode === "signup"
              ? t.auth.submitSignUp
              : mode === "forgot"
                ? t.auth.submitForgot
                : t.auth.submitSignIn}
          </Button>
        </form>

        {mode === "forgot" && (
          <button
            type="button"
            onClick={() => setMode("signin")}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-primary hover:underline"
          >
            <ArrowLeft className="size-4 rtl:rotate-180" />
            {t.auth.backToSignIn}
          </button>
        )}

        <p className="text-center text-xs text-muted-foreground">
          <Link to="/" className="hover:text-foreground">
            {t.common.appName} · {t.common.tagline}
          </Link>
        </p>
      </div>
    </AuthShell>
  );
}
