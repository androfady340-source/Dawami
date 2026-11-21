import type { Language } from "@/lib/i18n/messages";

const locale = (lang: Language) => (lang === "ar" ? "ar-EG" : "en-US");

export function formatDate(value: string | null | undefined, lang: Language): string {
  if (!value) return "—";
  // Plain dates (YYYY-MM-DD) are calendar days: format them without a time-zone shift.
  const date = /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T12:00:00Z`) : new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale(lang), {
    dateStyle: "medium",
    timeZone: /^\d{4}-\d{2}-\d{2}$/.test(value) ? "UTC" : undefined,
  }).format(date);
}

export function formatDateTime(value: string | null | undefined, lang: Language): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale(lang), { dateStyle: "medium", timeStyle: "short" }).format(
    date,
  );
}

export function formatNumber(value: number, lang: Language): string {
  return value.toLocaleString(locale(lang));
}

/** Time of day (e.g. 08:58) in a given time zone. */
export function formatTime(value: string | null | undefined, lang: Language, timeZone?: string): string {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";
  return new Intl.DateTimeFormat(locale(lang), { timeStyle: "short", timeZone }).format(date);
}

/** Distance for people: metres under 1 km, otherwise kilometres. */
export function formatDistance(meters: number, lang: Language): string {
  if (meters < 1000) return `${Math.round(meters).toLocaleString(locale(lang))} ${lang === "ar" ? "م" : "m"}`;
  const km = (meters / 1000).toLocaleString(locale(lang), { maximumFractionDigits: 1 });
  return `${km} ${lang === "ar" ? "كم" : "km"}`;
}
