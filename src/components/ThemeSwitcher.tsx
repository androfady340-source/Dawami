import { Check, Monitor, Moon, Sun } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { usePreferences, type ThemePreference } from "@/lib/preferences";
import { cn } from "@/lib/utils";

export function ThemeSwitcher({
  onChange,
  variant = "ghost",
  className,
}: {
  onChange?: (theme: ThemePreference) => void;
  variant?: "ghost" | "outline" | "heroOutline";
  className?: string;
}) {
  const { theme, setTheme, t } = usePreferences();
  const select = onChange ?? setTheme;
  const options: { value: ThemePreference; label: string; icon: typeof Sun }[] = [
    { value: "light", label: t.common.light, icon: Sun },
    { value: "dark", label: t.common.dark, icon: Moon },
    { value: "system", label: t.common.system, icon: Monitor },
  ];

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant={variant}
          size="icon"
          className={cn("size-8", className)}
          aria-label={t.common.theme}
        >
          <Sun className="dark:hidden" />
          <Moon className="hidden dark:block" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="min-w-40">
        <DropdownMenuLabel className="text-xs text-muted-foreground">
          {t.common.theme}
        </DropdownMenuLabel>
        {options.map((option) => (
          <DropdownMenuItem
            key={option.value}
            onSelect={() => select(option.value)}
            className="gap-2"
          >
            <option.icon className="size-4 text-muted-foreground" />
            <span className="flex-1">{option.label}</span>
            {theme === option.value && <Check className="size-4 text-primary" />}
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
