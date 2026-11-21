import { workforceMessages } from "@/lib/i18n/workforce";
import { usePreferences } from "@/lib/preferences";

export function useWorkforceText() {
  const { lang } = usePreferences();
  return workforceMessages[lang];
}

export const tabTrigger = "flex-1 whitespace-normal leading-tight sm:flex-none sm:whitespace-nowrap";
export const tabList = "h-auto w-full sm:h-9 sm:w-auto";

export function headMeta(title: string, description: string) {
  return {
    meta: [
      { title: `${title} · DAWAMI` },
      { name: "description", content: description },
      { property: "og:title", content: `${title} · DAWAMI` },
      { property: "og:description", content: description },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
      { name: "robots", content: "noindex" },
    ],
  };
}
