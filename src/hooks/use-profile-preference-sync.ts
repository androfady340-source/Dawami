import { useServerFn } from "@tanstack/react-start";
import { useEffect } from "react";

import { usePreferences } from "@/lib/preferences";
import { updateProfile, type Workspace } from "@/lib/workspace.functions";

const SYNC_KEY = "dawami_prefs_synced";

/**
 * Once per browser session after sign-in: apply the language/theme saved on the
 * profile. A brand-new profile adopts this device's choice instead.
 */
export function useProfilePreferenceSync(workspace: Workspace) {
  const { lang, theme, setLang, setTheme } = usePreferences();
  const save = useServerFn(updateProfile);

  useEffect(() => {
    try {
      if (window.sessionStorage.getItem(SYNC_KEY) === workspace.user.id) return;
      window.sessionStorage.setItem(SYNC_KEY, workspace.user.id);
    } catch {
      return;
    }

    const { profile } = workspace;
    if (profile.isPristine) {
      if (profile.preferredLanguage !== lang || profile.preferredTheme !== theme) {
        save({ data: { preferredLanguage: lang, preferredTheme: theme } }).catch(() => undefined);
      }
      return;
    }
    if (profile.preferredLanguage !== lang) setLang(profile.preferredLanguage);
    if (profile.preferredTheme !== theme) setTheme(profile.preferredTheme);
    // Run once per user; later changes go through the switchers.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [workspace.user.id]);
}
