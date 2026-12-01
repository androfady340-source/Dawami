import { Link } from "@tanstack/react-router";
import { CreditCard, LogOut, ShieldCheck, UserPlus, UserRound } from "lucide-react";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { useSignOut } from "@/hooks/use-sign-out";
import { usePreferences } from "@/lib/preferences";
import { subscriptionText } from "@/lib/i18n/subscriptions";
import type { CompanyRole } from "@/lib/permissions";

export function initialsFor(name: string | null, email: string | null): string {
  const source = (name ?? "").trim() || (email ?? "").split("@")[0] || "?";
  const parts = source.split(/\s+/).filter(Boolean);
  const letters =
    parts.length > 1
      ? (parts[0]?.charAt(0) ?? "") + (parts[1]?.charAt(0) ?? "")
      : source.slice(0, 2);
  return letters.toUpperCase();
}

export function UserMenu({
  fullName,
  email,
  avatarUrl,
  role,
  isPlatformOwner,
}: {
  fullName: string | null;
  email: string | null;
  avatarUrl: string | null;
  role: CompanyRole | null;
  isPlatformOwner: boolean;
}) {
  const { t, lang } = usePreferences();
  const signOut = useSignOut();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button
          variant="ghost"
          className="h-9 gap-2 rounded-full px-1 sm:pe-3"
          aria-label={t.nav.profile}
        >
          <Avatar className="size-7">
            {avatarUrl && <AvatarImage src={avatarUrl} alt="" />}
            <AvatarFallback className="bg-gradient-brand text-xs font-semibold text-primary-foreground">
              {initialsFor(fullName, email)}
            </AvatarFallback>
          </Avatar>
          <span className="hidden max-w-32 truncate text-sm font-medium sm:inline">
            {fullName || email}
          </span>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel className="space-y-1.5 py-2">
          <div className="truncate text-sm font-semibold">
            {fullName || t.dashboard.greetingFallback}
          </div>
          <div className="truncate text-xs font-normal text-muted-foreground" dir="ltr">
            {email}
          </div>
          <div className="flex flex-wrap gap-1.5 pt-1">
            {role && <Badge variant="secondary">{t.roles[role]}</Badge>}
            {isPlatformOwner && (
              <Badge className="gap-1 bg-gradient-gold text-gold-foreground">
                <ShieldCheck className="size-3" />
                {t.roles.platform_owner}
              </Badge>
            )}
          </div>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        <DropdownMenuItem asChild>
          <Link to="/profile" className="gap-2">
            <UserRound className="size-4" />
            {t.nav.profile}
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link to="/join" className="gap-2">
            <UserPlus className="size-4" />
            {t.nav.join}
          </Link>
        </DropdownMenuItem>
        {isPlatformOwner && (
          <DropdownMenuItem asChild>
            <Link to="/platform-owner" className="gap-2">
              <CreditCard className="size-4" />
              {subscriptionText(lang).owner.title}
            </Link>
          </DropdownMenuItem>
        )}
        <DropdownMenuSeparator />
        <DropdownMenuItem
          onSelect={() => void signOut()}
          className="gap-2 text-destructive focus:text-destructive"
        >
          <LogOut className="size-4 rtl:rotate-180" />
          {t.common.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
