import { createIsomorphicFn } from "@tanstack/react-start";
import { getCookie } from "@tanstack/react-start/server";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";

import {
  DEFAULT_LANGUAGE,
  directionFor,
  format,
  messages,
  type Language,
  type Messages,
} from "@/lib/i18n/messages";

export type ThemePreference = "light" | "dark" | "system";

export const LANG_COOKIE = "dawami_lang";
export const THEME_COOKIE = "dawami_theme";
const ONE_YEAR = 60 * 60 * 24 * 365;

export interface InitialPreferences {
  lang: Language;
  theme: ThemePreference;
}

export function parseLanguage(value: string | undefined | null): Language {
  return value === "en" || value === "ar" ? value : DEFAULT_LANGUAGE;
}

export function parseTheme(value: string | undefined | null): ThemePreference {
  return value === "light" || value === "dark" || value === "system" ? value : "system";
}

function readDocumentCookie(name: string): string | undefined {
  const match = document.cookie.match(new RegExp(`(?:^|; )${name}=([^;]*)`));
  return match?.[1] !== undefined ? decodeURIComponent(match[1]) : undefined;
}

/** Same value on server (request cookie) and client (document.cookie), so SSR and hydration agree. */
export const readInitialPreferences = createIsomorphicFn()
  .server((): InitialPreferences => ({
    lang: parseLanguage(getCookie(LANG_COOKIE)),
    theme: parseTheme(getCookie(THEME_COOKIE)),
  }))
  .client((): InitialPreferences => ({
    lang: parseLanguage(readDocumentCookie(LANG_COOKIE)),
    theme: parseTheme(readDocumentCookie(THEME_COOKIE)),
  }));

/** Runs before first paint to apply the saved theme without a flash. */
export const THEME_BOOT_SCRIPT = `(function(){try{var m=document.cookie.match(/(?:^|; )${THEME_COOKIE}=([^;]+)/);var t=m?m[1]:'system';var d=t==='dark'||(t!=='light'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',d);document.documentElement.style.colorScheme=d?'dark':'light';}catch(e){}})();`;

function writeCookie(name: string, value: string) {
  document.cookie = `${name}=${encodeURIComponent(value)}; path=/; max-age=${ONE_YEAR}; samesite=lax`;
}

function applyTheme(theme: ThemePreference) {
  const prefersDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
  const dark = theme === "dark" || (theme === "system" && prefersDark);
  document.documentElement.classList.toggle("dark", dark);
  document.documentElement.style.colorScheme = dark ? "dark" : "light";
}

interface PreferencesValue {
  lang: Language;
  dir: "rtl" | "ltr";
  theme: ThemePreference;
  t: Messages;
  fmt: typeof format;
  setLang: (lang: Language) => void;
  setTheme: (theme: ThemePreference) => void;
}

const PreferencesContext = createContext<PreferencesValue | null>(null);

export function PreferencesProvider({
  initial,
  children,
}: {
  initial: InitialPreferences;
  children: ReactNode;
}) {
  const [lang, setLangState] = useState<Language>(initial.lang);
  const [theme, setThemeState] = useState<ThemePreference>(initial.theme);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = directionFor(lang);
  }, [lang]);

  useEffect(() => {
    applyTheme(theme);
    if (theme !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const onChange = () => applyTheme("system");
    media.addEventListener("change", onChange);
    return () => media.removeEventListener("change", onChange);
  }, [theme]);

  const setLang = useCallback((next: Language) => {
    writeCookie(LANG_COOKIE, next);
    setLangState(next);
  }, []);

  const setTheme = useCallback((next: ThemePreference) => {
    writeCookie(THEME_COOKIE, next);
    setThemeState(next);
  }, []);

  const value = useMemo<PreferencesValue>(
    () => ({
      lang,
      dir: directionFor(lang),
      theme,
      t: messages[lang],
      fmt: format,
      setLang,
      setTheme,
    }),
    [lang, theme, setLang, setTheme],
  );

  return <PreferencesContext.Provider value={value}>{children}</PreferencesContext.Provider>;
}

export function usePreferences(): PreferencesValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) throw new Error("usePreferences must be used inside PreferencesProvider");
  return ctx;
}
