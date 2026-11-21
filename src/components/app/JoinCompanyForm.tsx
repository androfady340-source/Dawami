import { useServerFn } from "@tanstack/react-start";
import { KeyRound, Loader2 } from "lucide-react";
import { useState, type FormEvent } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { supabase } from "@/integrations/supabase/client";
import { errorMessage } from "@/lib/app-errors";
import { normalizeInviteCode } from "@/lib/permissions";
import { usePreferences } from "@/lib/preferences";
import { joinCompanyWithCode } from "@/lib/workspace.functions";

/** Code entry used by onboarding, the waiting screen and "Join a company". */
export function JoinCompanyForm({
  onJoined,
  autoFocus,
}: {
  onJoined: (result: { companyId: string; companyName: string | null }) => void | Promise<void>;
  autoFocus?: boolean;
}) {
  const { t } = usePreferences();
  const join = useServerFn(joinCompanyWithCode);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function onSubmit(e: FormEvent) {
    e.preventDefault();
    setError(null);
    const normalized = normalizeInviteCode(code);
    if (normalized.length === 0) return setError(t.auth.codeRequired);
    if (normalized.length < 8 || normalized.length > 16) return setError(t.auth.invalidCode);
    setBusy(true);
    try {
      const { data: found } = await supabase.rpc("check_invitation_code", { _code: normalized });
      const companyName = found?.[0]?.company_name ?? null;
      const { companyId } = await join({ data: { code: normalized } });
      setCode("");
      await onJoined({ companyId, companyName });
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <div className="space-y-2">
        <Label htmlFor="join-code">{t.auth.invitationCode}</Label>
        <div className="relative">
          <KeyRound className="pointer-events-none absolute start-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            id="join-code"
            dir="ltr"
            value={code}
            onChange={(e) => setCode(e.target.value.toUpperCase())}
            placeholder="ABCDE-FGHJK"
            autoComplete="off"
            maxLength={24}
            className="h-11 ps-9 text-start font-mono tracking-widest"
            autoFocus={autoFocus}
          />
        </div>
        <p className="text-xs text-muted-foreground">{t.auth.invitationCodeHint}</p>
      </div>
      {error && (
        <p role="alert" className="rounded-md bg-destructive/10 px-3 py-2 text-sm text-destructive">
          {error}
        </p>
      )}
      <Button type="submit" variant="hero" size="xl" className="w-full" disabled={busy}>
        {busy && <Loader2 className="animate-spin" />}
        {busy ? t.onboarding.joining : t.onboarding.join}
      </Button>
    </form>
  );
}
