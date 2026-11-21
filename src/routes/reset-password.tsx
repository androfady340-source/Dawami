import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { Loader2 } from "lucide-react";
import { useEffect, useState, type FormEvent } from "react";
import { toast } from "sonner";

import { AuthShell } from "@/components/auth/AuthShell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { usePreferences } from "@/lib/preferences";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Reset password · DAWAMI" },
      { name: "description", content: "Choose a new password for your DAWAMI account." },
      { property: "og:title", content: "Reset password · DAWAMI" },
      { property: "og:description", content: "Choose a new password for your DAWAMI account." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  }),
  component: ResetPasswordPage,
});

function ResetPasswordPage() {
  const { t } = usePreferences();
  const navigate = useNavigate();
  const [status, setStatus] = useState<"checking" | "ready" | "invalid">("checking");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    const isRecoveryLink = window.location.hash.includes("type=recovery");
    const { data } = supabase.auth.onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") setStatus("ready");
    });
    supabase.auth.getSession().then(({ data: s }) => {
      if (s.session && isRecoveryLink) setStatus("ready");
      else if (!isRecoveryLink) setStatus((prev) => (prev === "checking" ? "invalid" : prev));
    });
    const timer = window.setTimeout(
      () => setStatus((prev) => (prev === "checking" ? "invalid" : prev)),
      4000,
    );
    return () => {
      data.subscription.unsubscribe();
      window.clearTimeout(timer);
    };
  }, []);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) return setError(t.auth.weakPassword);
    if (password !== confirm) return setError(t.auth.passwordsMismatch);
    setBusy(true);
    const { error } = await supabase.auth.updateUser({ password });
    setBusy(false);
    if (error)
      return setError(error.code === "weak_password" ? t.auth.weakPassword : t.common.genericError);
    toast.success(t.auth.passwordUpdated);
    navigate({ to: "/dashboard", replace: true });
  }

  return (
    <AuthShell>
      <div className="space-y-7">
        <div className="space-y-2">
          <h1 className="text-3xl font-semibold">{t.auth.newPasswordTitle}</h1>
          <p className="text-sm text-muted-foreground">{t.auth.newPasswordSubtitle}</p>
        </div>

        {status === "checking" && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" />
            {t.common.loading}
          </div>
        )}

        {status === "invalid" && (
          <div className="space-y-4">
            <p className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {t.auth.invalidRecovery}
            </p>
            <Button asChild variant="outline">
              <Link to="/auth" search={{ mode: "forgot" }}>
                {t.auth.submitForgot}
              </Link>
            </Button>
          </div>
        )}

        {status === "ready" && (
          <form onSubmit={onSubmit} className="space-y-4" noValidate>
            <div className="space-y-2">
              <Label htmlFor="new-password">{t.auth.newPassword}</Label>
              <Input
                id="new-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="h-11"
              />
              <p className="text-xs text-muted-foreground">{t.auth.passwordHint}</p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm-password">{t.auth.confirmPassword}</Label>
              <Input
                id="confirm-password"
                type="password"
                dir="ltr"
                autoComplete="new-password"
                value={confirm}
                onChange={(e) => setConfirm(e.target.value)}
                className="h-11"
              />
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
              {t.auth.updatePassword}
            </Button>
          </form>
        )}
      </div>
    </AuthShell>
  );
}
