import { cn } from "@/lib/utils";
import { usePreferences } from "@/lib/preferences";

/** DAWAMI mark: a pointed arch framing a rising sun — the start of the working day. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <span
      className={cn(
        "relative inline-flex size-9 shrink-0 items-center justify-center rounded-xl bg-gradient-brand shadow-elegant",
        className,
      )}
      aria-hidden="true"
    >
      <svg viewBox="0 0 32 32" className="size-[62%]" fill="none">
        <path
          d="M6 28V15.5C6 9.7 10.5 5 16 3c5.5 2 10 6.7 10 12.5V28"
          stroke="var(--primary-foreground)"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="16" cy="19" r="4.2" fill="var(--gold)" />
        <path d="M9.5 28h13" stroke="var(--gold)" strokeWidth="2.6" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export function Logo({
  className,
  wordmarkClassName,
  showWordmark = true,
}: {
  className?: string;
  wordmarkClassName?: string;
  showWordmark?: boolean;
}) {
  const { t } = usePreferences();
  return (
    <span className={cn("inline-flex items-center gap-2.5", className)}>
      <LogoMark />
      {showWordmark && (
        <span
          className={cn("font-display text-xl font-semibold tracking-tight", wordmarkClassName)}
        >
          {t.common.appName}
        </span>
      )}
    </span>
  );
}
