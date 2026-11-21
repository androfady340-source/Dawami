import { Check, Languages } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { Language } from "@/lib/i18n/messages";
import { usePreferences } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({
  onChange,
  variant = "ghost",
  className,
}: {
  onChange?: (lang: Language) => void;
  variant?: "ghost" | "outline" | "heroOutline";
  className?: string;
}) {
  const { lang, setLang, t } = usePreferences();
  const options: { value: Language; label: string }[] = [
    { value: "ar", label: t.common.arabic },
    { value: "en", label: t.common.english },
  ];
  const select = onChange ?? setLang;

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size="sm"
          className={cn("gap-1.5", className)}
          aria-label={t.common.language}
        >
          <Languages />
          <span className="font-medium">{lang === "ar" ? "EN" : "ع"}</span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t.common.language}
        </DropdownMenuLabel>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => select(option.value)}
            lang={option.value}
            className="justify-between"
          >
            {option.label}
            {lang === option.value && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
