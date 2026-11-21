import { useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useCallback } from "react";
import { toast } from "sonner";

import type { Language } from "@/lib/i18n/messages";
import { usePreferences, type ThemePreference } from "@/lib/preferences";
import { updateProfile, type Workspace } from "@/lib/workspace.functions";

/** Language/theme setters for signed-in users: apply locally and save to the profile. */
export function usePersistedPreferences() {
  const { setLang, setTheme, t } = usePreferences();
  const save = useServerFn(updateProfile);
  const queryClient = useQueryClient();

  const patchCache = useCallback(
    (patch: Partial<Workspace["profile"]>) => {
      queryClient.setQueryData<Workspace>(["workspace"], (prev) =>
        prev ? { ...prev, profile: { ...prev.profile, ...patch, isPristine: false } } : prev,
      );
    },
    [queryClient],
  );

  const persistLang = useCallback(
    (lang: Language) => {
      setLang(lang);
      patchCache({ preferredLanguage: lang });
      save({ data: { preferredLanguage: lang } }).catch(() => toast.error(t.common.genericError));
    },
    [setLang, patchCache, save, t],
  );

  const persistTheme = useCallback(
    (theme: ThemePreference) => {
      setTheme(theme);
      patchCache({ preferredTheme: theme });
      save({ data: { preferredTheme: theme } }).catch(() => toast.error(t.common.genericError));
    },
    [setTheme, patchCache, save, t],
  );

  return { setLang: persistLang, setTheme: persistTheme };
}
